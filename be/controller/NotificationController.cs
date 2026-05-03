using be.config;
using be.model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace be.controller
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificationController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public NotificationController(ApplicationDbContext context)
        {
            _context = context;
        }

        // All roles: Get notifications (students see only their own)
        [HttpGet]
        public async Task<IActionResult> GetNotifications()
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;
            const int pageSize = 8;

            var page = int.TryParse(Request.Query["page"], out var p) && p > 0 ? p : 1;

            IQueryable<Notification> query = _context.Notifications;

            if (userRole == "Student" && !string.IsNullOrEmpty(userId))
            {
                // Students should only see their own notifications that were created by Staff or Admin
                var uid = int.Parse(userId);
                query = query.Where(n => n.UserId == uid && _context.Logs.Any(l => l.TableName == "Notifications" && l.Action == "Create" && l.RecordId == n.Id && _context.Users.Any(u => u.Id == l.UserId && (u.Role == "Admin" || u.Role == "Staff"))));
            }

            var totalCount = await query.CountAsync();
            var totalPages = (totalCount + pageSize - 1) / pageSize;

            var notifications = await query
                .OrderByDescending(n => n.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return Ok(new
            {
                data = notifications,
                pagination = new
                {
                    currentPage = page,
                    limit = pageSize,
                    totalCount,
                    totalPages,
                    hasNextPage = page < totalPages,
                    hasPreviousPage = page > 1
                }
            });
        }

        // Get notification details
        [HttpGet("{id}")]
        public async Task<IActionResult> GetNotification(int id)
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;

            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null)
                return NotFound();

            if (userRole == "Student")
            {
                if (string.IsNullOrEmpty(userId))
                    return Forbid();

                var sid = int.Parse(userId);
                // Student may only view if the notification is for them AND it was created by Staff/Admin
                var createdByStaffOrAdmin = await IsCreatedByStaffOrAdminAsync(notification.Id);
                if (notification.UserId != sid || !createdByStaffOrAdmin)
                    return Forbid();
            }

            return Ok(notification);
        }

        // Helper: check whether a notification was created by a Staff or Admin user
        private async Task<bool> IsCreatedByStaffOrAdminAsync(int notificationId)
        {
            return await (from l in _context.Logs
                          join u in _context.Users on l.UserId equals u.Id
                          where l.TableName == "Notifications" && l.Action == "Create" && l.RecordId == notificationId
                                && (u.Role == "Admin" || u.Role == "Staff")
                          select l).AnyAsync();
        }

        // Admin/Staff: Create a violation notification for a student
        [HttpPost("violation")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> CreateViolation([FromBody] CreateNotificationRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            if (request.UserId <= 0)
                return BadRequest(new { message = "UserId (student) is required" });

            var notification = new Notification
            {
                UserId = request.UserId,
                Title = request.Title,
                Description = request.Description,
                Status = "Violate",
                CreatedAt = DateTime.Now
            };

            _context.Notifications.Add(notification);
            await _context.SaveChangesAsync();

            _context.Logs.Add(new Log
            {
                TableName = "Notifications",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = notification.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetNotification), new { id = notification.Id }, notification);
        }

        // Student only: Create notification (support request)
        [HttpPost]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> CreateNotification([FromBody] CreateNotificationRequest request)
        {
            var userId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var notification = new Notification
            {
                UserId = request.UserId > 0 ? request.UserId : int.Parse(userId!),
                Title = request.Title,
                Description = request.Description,
                Status = "Pending",
                CreatedAt = DateTime.Now
            };

            _context.Notifications.Add(notification);
            await _context.SaveChangesAsync();

            _context.Logs.Add(new Log
            {
                TableName = "Notifications",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = notification.Id,
                UserId = int.Parse(userId)
            });
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetNotification), new { id = notification.Id }, notification);
        }

        // Admin/Staff: Update notification status
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> UpdateNotification(int id, [FromBody] UpdateNotificationRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null || notification.IsDeleted)
                return NotFound();

            notification.Status = request.Status ?? notification.Status;
            notification.Title = request.Title ?? notification.Title;
            notification.Description = request.Description ?? notification.Description;

            _context.Notifications.Update(notification);
            _context.Logs.Add(new Log
            {
                TableName = "Notifications",
                Action = "Update",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = notification.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(notification);
        }

        // Admin only: Delete notification (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteNotification(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null)
                return NotFound();

            notification.IsDeleted = true;
            notification.Status = "Rejected";
            _context.Notifications.Update(notification);
            _context.Logs.Add(new Log
            {
                TableName = "Notifications",
                Action = "Delete",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = notification.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Admin only: Restore soft-deleted notification back to pending
        [HttpPut("{id}/restore")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RestoreNotification(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var notification = await _context.Notifications.FindAsync(id);
            if (notification == null)
                return NotFound();

            if (!notification.IsDeleted)
                return BadRequest(new { message = "Thong bao nay chua bi xoa" });

            notification.IsDeleted = false;
            notification.Status = "Pending";
            _context.Notifications.Update(notification);
            _context.Logs.Add(new Log
            {
                TableName = "Notifications",
                Action = "Restore",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = notification.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(notification);
        }
    }

    public class CreateNotificationRequest
    {
        public int UserId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }

    public class UpdateNotificationRequest
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
    }
}
