using be.config;
using be.model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace be.controller
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class LogController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private const int PageSize = 8;

        public LogController(ApplicationDbContext context)
        {
            _context = context;
        }

        // Admin/Staff: Get logs with filters (time range + action), fixed pagination size = 8
        [HttpGet]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> GetLogs(
            [FromQuery] int page = 1,
            [FromQuery] DateTime? fromTime = null,
            [FromQuery] DateTime? toTime = null,
            [FromQuery] string? action = null)
        {
            if (page < 1) page = 1;

            var logs = await _context.Logs
                .Include(l => l.User)
                .ToListAsync();

            IEnumerable<Log> filtered = logs;

            if (!string.IsNullOrWhiteSpace(action))
            {
                var normalizedAction = action.Trim();
                filtered = filtered.Where(l => l.Action.Contains(normalizedAction, StringComparison.OrdinalIgnoreCase));
            }

            if (fromTime.HasValue)
            {
                var from = fromTime.Value;
                filtered = filtered.Where(l => TryParseActionTime(l.ActionTime, out var actionTime) && actionTime >= from);
            }

            if (toTime.HasValue)
            {
                var to = toTime.Value;
                filtered = filtered.Where(l => TryParseActionTime(l.ActionTime, out var actionTime) && actionTime <= to);
            }

            filtered = filtered.OrderByDescending(l => ParseActionTimeOrMin(l.ActionTime));

            var totalCount = filtered.Count();
            var totalPages = (totalCount + PageSize - 1) / PageSize;
            var pagedLogs = filtered
                .Skip((page - 1) * PageSize)
                .Take(PageSize)
                .Select(l => new
                {
                    l.Id,
                    l.TableName,
                    l.Action,
                    l.ActionTime,
                    l.RecordId,
                    l.UserId,
                    UserName = l.User != null ? l.User.Name : null,
                    UserRole = l.User != null ? l.User.Role : null
                })
                .ToList();

            return Ok(new
            {
                data = pagedLogs,
                pagination = new
                {
                    currentPage = page,
                    limit = PageSize,
                    totalCount,
                    totalPages,
                    hasNextPage = page < totalPages,
                    hasPreviousPage = page > 1
                },
                filters = new
                {
                    fromTime,
                    toTime,
                    action
                }
            });
        }

        // Admin only: Hard delete log
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteLog(int id)
        {
            var log = await _context.Logs.FindAsync(id);
            if (log == null)
                return NotFound(new { message = "Khong tim thay log" });

            _context.Logs.Remove(log);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static bool TryParseActionTime(string actionTime, out DateTime parsed)
        {
            if (DateTime.TryParseExact(
                actionTime,
                "yyyy-MM-dd HH:mm:ss",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out parsed))
            {
                return true;
            }

            return DateTime.TryParse(actionTime, out parsed);
        }

        private static DateTime ParseActionTimeOrMin(string actionTime)
        {
            return TryParseActionTime(actionTime, out var parsed) ? parsed : DateTime.MinValue;
        }
    }
}
