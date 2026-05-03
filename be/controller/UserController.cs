using be.config;
using be.model;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace be.controller
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UserController : ControllerBase
    {
        private const long MaxImageBytes = 50 * 1024 * 1024;
        private readonly ApplicationDbContext _context;
        private readonly IPasswordHasher<User> _passwordHasher;
        private readonly IWebHostEnvironment _environment;

        public UserController(
            ApplicationDbContext context,
            IPasswordHasher<User> passwordHasher,
            IWebHostEnvironment environment)
        {
            _context = context;
            _passwordHasher = passwordHasher;
            _environment = environment;
        }

        // Admin only: Get all users (paginated) - includes deleted
        [HttpGet]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers([FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users;
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages });
        }

        // Admin/Staff: Get all students (paginated) - includes deleted
        [HttpGet("students")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> GetStudents([FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users.Where(u => u.Role == "Student");
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages });
        }

        // Admin only: Get all staff (paginated) - includes deleted
        [HttpGet("staff")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetStaff([FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users.Where(u => u.Role == "Staff");
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages });
        }

        // Admin only: Search all users by name or code (paginated) - includes deleted
        [HttpGet("search")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> SearchUsers([FromQuery] string search = "", [FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users.Where(u =>
                (u.Name.Contains(search) || u.Code.Contains(search)));
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages, search });
        }

        // Admin/Staff: Search students by name or code (paginated) - includes deleted
        [HttpGet("search-students")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> SearchStudents([FromQuery] string search = "", [FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users.Where(u => u.Role == "Student" &&
                (u.Name.Contains(search) || u.Code.Contains(search)));
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages, search });
        }

        // Admin only: Search staff by name or code (paginated) - includes deleted
        [HttpGet("search-staff")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> SearchStaff([FromQuery] string search = "", [FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Users.Where(u => u.Role == "Staff" &&
                (u.Name.Contains(search) || u.Code.Contains(search)));
            var total = await query.CountAsync();
            var users = await query.Skip((page - 1) * limit)
                                    .Take(limit)
                                    .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = users, total, page, limit, totalPages, search });
        }

        // Admin/Staff: Get list of students (id, code, name) for dropdown/selection
        [HttpGet("student-list")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> GetStudentList()
        {
            var students = await _context.Users
                .Where(u => u.Role == "Student" && !u.IsDeleted)
                .Select(u => new { u.Id, u.Code, u.Name, u.Email })
                .ToListAsync();

            return Ok(students);
        }

        // Get user profile (includes deleted)
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUser(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound();

            return Ok(user);
        }

        // Student: Get own profile
        [HttpGet("me")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> GetMyProfile()
        {
            var userId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var user = await _context.Users
                .Where(u => u.Id == int.Parse(userId) && !u.IsDeleted)
                .Select(u => new
                {
                    u.Id,
                    u.Code,
                    u.Name,
                    u.Email,
                    u.Phone,
                    u.Image,
                    u.Role,
                    u.CreatedAt,
                    u.UpdatedAt
                })
                .FirstOrDefaultAsync();

            if (user == null)
                return NotFound(new { message = "User not found" });

            return Ok(user);
        }

        // Student: Update own profile image (multipart/form-data)
        [HttpPut("me/image")]
        [Authorize(Roles = "Student")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UpdateMyImage([FromForm] IFormFile image)
        {
            var validation = ValidateImageFile(image);
            if (validation != null)
                return validation;

            var userId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == int.Parse(userId) && !u.IsDeleted);
            if (user == null)
                return NotFound(new { message = "User not found" });

            var imagePath = await SaveImageAsync(image, "uploads/users", user.Image);
            user.Image = imagePath;
            user.UpdatedAt = DateTime.Now;

            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "UpdateMyImage",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = user.Id
            });
            await _context.SaveChangesAsync();

            return Ok(new { image = user.Image });
        }

        // Admin/Staff: Create user (multipart/form-data, image optional)
        [HttpPost]
        [Authorize(Roles = "Admin,Staff")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> CreateUser([FromForm] CreateUserRequest request)
        {
            var actorRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorRole) || string.IsNullOrEmpty(actorId))
                return Unauthorized();

            if (actorRole == "Staff" && request.Role != "Student")
                return Forbid();

            if (actorRole == "Admin" && request.Role != "Student" && request.Role != "Staff")
                return BadRequest(new { message = "Admin can only create Student or Staff." });

            // Check email uniqueness
            var emailExists = await _context.Users.AnyAsync(u => u.Email.ToLower() == request.Email.ToLower());
            if (emailExists)
                return Conflict(new { message = "Email already exists" });

            var imagePath = string.Empty;
            if (request.Image != null)
            {
                var validation = ValidateImageFile(request.Image);
                if (validation != null)
                    return validation;

                imagePath = await SaveImageAsync(request.Image, "uploads/users", null);
            }

            var user = new User
            {
                Name = request.Name,
                Email = request.Email,
                Phone = request.Phone,
                Image = imagePath,
                Role = request.Role,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            };
            user.Password = _passwordHasher.HashPassword(user, request.Password);

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            user.Code = user.Role == "Staff" ? $"CB00{user.Id}" : $"SV00{user.Id}";
            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetUser), new { id = user.Id }, user);
        }

        // Admin/Staff: Update user (multipart/form-data, image optional)
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Staff")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UpdateUser(int id, [FromForm] UpdateUserRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound();

            // Check email uniqueness if email is being updated
            if (!string.IsNullOrEmpty(request.Email) && request.Email != user.Email)
            {
                var emailExists = await _context.Users.AnyAsync(u => u.Id != id && u.Email.ToLower() == request.Email.ToLower());
                if (emailExists)
                    return Conflict(new { message = "Email already exists" });
            }

            user.Name = request.Name ?? user.Name;
            user.Email = request.Email ?? user.Email;
            user.Phone = request.Phone ?? user.Phone;
            user.UpdatedAt = DateTime.Now;

            // Handle role change - only Admin can change role
            if (!string.IsNullOrEmpty(request.Role) && request.Role != user.Role)
            {
                var actorRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
                if (actorRole != "Admin")
                    return Unauthorized(new { message = "Only Admin can change user role" });

                if (request.Role != "Student" && request.Role != "Staff")
                    return BadRequest(new { message = "Role must be Student or Staff" });

                user.Role = request.Role;
            }

            // Handle image upload if provided
            if (request.Image != null)
            {
                var validation = ValidateImageFile(request.Image);
                if (validation != null)
                    return validation;

                user.Image = await SaveImageAsync(request.Image, "uploads/users", user.Image);
            }

            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "Update",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(user);
        }

        // Admin: Delete user (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound();

            user.IsDeleted = true;
            user.UpdatedAt = DateTime.Now;

            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "Delete",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Admin: Restore deleted user
        [HttpPost("{id}/restore")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RestoreUser(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound();

            if (!user.IsDeleted)
                return BadRequest(new { message = "User is not deleted" });

            user.IsDeleted = false;
            user.UpdatedAt = DateTime.Now;

            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "Restore",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(user);
        }

        // Change own password
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            var userId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(int.Parse(userId));
            if (user == null)
                return NotFound();

            var verifyResult = _passwordHasher.VerifyHashedPassword(user, user.Password, request.OldPassword);
            if (verifyResult == PasswordVerificationResult.Failed)
            {
                if (user.Password != request.OldPassword)
                    return BadRequest(new { message = "Old password is incorrect" });
            }

            user.Password = _passwordHasher.HashPassword(user, request.NewPassword);
            user.UpdatedAt = DateTime.Now;

            _context.Users.Update(user);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Password changed successfully" });
        }

        // Admin/Staff/Student: Upload user image (multipart/form-data)
        [HttpPost("{id}/image")]
        [Authorize(Roles = "Admin,Staff,Student")]
        public async Task<IActionResult> UploadUserImage(int id, IFormFile image)
        {
            var validation = ValidateImageFile(image);
            if (validation != null)
                return validation;

            var actorId = User.FindFirst("UserId")?.Value;
            var actorRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            if (string.IsNullOrEmpty(actorId) || string.IsNullOrEmpty(actorRole))
                return Unauthorized();

            var user = await _context.Users.FindAsync(id);
            if (user == null)
                return NotFound();

            if (actorRole == "Student" && actorId != id.ToString())
                return Forbid();

            if (actorRole == "Staff" && (actorId != id.ToString() && user.Role != "Student"))
                return Forbid();

            var imagePath = await SaveImageAsync(image, "uploads/users", user.Image);
            user.Image = imagePath;
            user.UpdatedAt = DateTime.Now;

            _context.Users.Update(user);
            _context.Logs.Add(new Log
            {
                TableName = "Users",
                Action = "UpdateImage",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = user.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(new { image = user.Image });
        }

        private IActionResult? ValidateImageFile(IFormFile image)
        {
            if (image == null || image.Length == 0)
                return BadRequest(new { message = "Image file is required" });

            if (image.Length > MaxImageBytes)
                return BadRequest(new { message = "Image file size must be 50MB or less" });

            var extension = Path.GetExtension(image.FileName).ToLowerInvariant();
            if (extension != ".jpg" && extension != ".jpeg" && extension != ".png")
                return BadRequest(new { message = "Only JPG or PNG files are allowed" });

            var contentType = image.ContentType?.ToLowerInvariant();
            if (contentType != "image/jpeg" && contentType != "image/png")
                return BadRequest(new { message = "Only JPG or PNG files are allowed" });

            return null;
        }

        private async Task<string> SaveImageAsync(IFormFile image, string relativeFolder, string? oldPath)
        {
            var webRoot = string.IsNullOrWhiteSpace(_environment.WebRootPath)
                ? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot")
                : _environment.WebRootPath;

            var safeFolder = relativeFolder.Replace("/", Path.DirectorySeparatorChar.ToString());
            var folderPath = Path.Combine(webRoot, safeFolder);
            Directory.CreateDirectory(folderPath);

            var extension = Path.GetExtension(image.FileName);
            var fileName = $"{Guid.NewGuid():N}{extension}";
            var filePath = Path.Combine(folderPath, fileName);

            await using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await image.CopyToAsync(stream);
            }

            if (!string.IsNullOrWhiteSpace(oldPath))
            {
                TryDeleteOldFile(webRoot, oldPath);
            }

            var relativePath = $"/{relativeFolder.TrimEnd('/')}/{fileName}";
            return relativePath;
        }

        private void TryDeleteOldFile(string webRoot, string oldPath)
        {
            var trimmed = oldPath.TrimStart('/', '\\');
            var combined = Path.Combine(webRoot, trimmed.Replace("/", Path.DirectorySeparatorChar.ToString()));
            var fullPath = Path.GetFullPath(combined);

            if (!fullPath.StartsWith(Path.GetFullPath(webRoot), StringComparison.OrdinalIgnoreCase))
                return;

            if (System.IO.File.Exists(fullPath))
            {
                System.IO.File.Delete(fullPath);
            }
        }
    }

    public class CreateUserRequest
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public IFormFile? Image { get; set; }
        public string Role { get; set; } = "Student";
        public string Code { get; set; } = string.Empty;
    }

    public class UpdateUserRequest
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Role { get; set; }
        public IFormFile? Image { get; set; }
    }

    public class ChangePasswordRequest
    {
        public string OldPassword { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }
}
