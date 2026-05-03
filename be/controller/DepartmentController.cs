using be.config;
using be.model;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace be.controller
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DepartmentController : ControllerBase
    {
        private const long MaxImageBytes = 50 * 1024 * 1024;
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public DepartmentController(ApplicationDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        // All roles: Get all departments (paginated, includes deleted)
        [HttpGet]
        public async Task<IActionResult> GetAllDepartments([FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Departments;
            var total = await query.CountAsync();
            var departments = await query.Skip((page - 1) * limit)
                                          .Take(limit)
                                          .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = departments, total, page, limit, totalPages });
        }

        // Admin/Staff: Get list of all departments (id, name) for dropdown/selection - excludes deleted
        [HttpGet("list")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> GetDepartmentList()
        {
            var departments = await _context.Departments
                .Where(d => !d.IsDeleted)
                .Select(d => new { d.Id, d.Name })
                .ToListAsync();

            return Ok(departments);
        }

        // Search departments by name (includes deleted records)
        [HttpGet("search")]
        public async Task<IActionResult> SearchDepartments([FromQuery] string? name, [FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            if (string.IsNullOrWhiteSpace(name))
                return BadRequest(new { message = "Query parameter 'name' is required" });

            var q = name.Trim().ToLowerInvariant();
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;

            var query = _context.Departments.Where(d => d.Name.ToLower().Contains(q));
            var total = await query.CountAsync();
            var departments = await query.Skip((page - 1) * limit)
                                         .Take(limit)
                                         .ToListAsync();
            var totalPages = (total + limit - 1) / limit;

            return Ok(new { data = departments, total, page, limit, totalPages });
        }

        // Get department details
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDepartment(int id)
        {
            var department = await _context.Departments.FindAsync(id);
            if (department == null || department.IsDeleted)
                return NotFound();

            return Ok(department);
        }

        // Admin/Staff: Create department (multipart/form-data, image optional)
        [HttpPost]
        [Authorize(Roles = "Admin,Staff")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> CreateDepartment([FromForm] CreateDepartmentRequest request)
        {
            var name = (request.Name ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(name))
                return BadRequest(new { message = "Name is required" });

            // Check uniqueness (case-insensitive)
            var exists = await _context.Departments.AnyAsync(d => d.Name.ToLower() == name.ToLower());
            if (exists)
                return Conflict(new { message = "Department with this name already exists" });

            var department = new Department
            {
                Name = name,
                Capacity = request.Capacity,
                Price = request.Price,
                Description = request.Description
            };

            if (request.Image != null)
            {
                var validation = ValidateImageFile(request.Image);
                if (validation != null)
                    return validation;

                department.Image = await SaveImageAsync(request.Image, "uploads/departments", null);
            }

            _context.Departments.Add(department);
            await _context.SaveChangesAsync();

            var actorId = User.FindFirst("UserId")?.Value;
            if (!string.IsNullOrEmpty(actorId))
            {
                _context.Logs.Add(new Log
                {
                    TableName = "Departments",
                    Action = "Create",
                    ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                    RecordId = department.Id,
                    UserId = int.Parse(actorId)
                });
                await _context.SaveChangesAsync();
            }

            return CreatedAtAction(nameof(GetDepartment), new { id = department.Id }, department);
        }

        // Admin/Staff: Update department (multipart/form-data, image optional)
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Staff")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UpdateDepartment(int id, [FromForm] UpdateDepartmentRequest request)
        {
            var department = await _context.Departments.FindAsync(id);
            if (department == null || department.IsDeleted)
                return NotFound();
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            if (!string.IsNullOrWhiteSpace(request.Name))
            {
                var newName = request.Name.Trim();
                if (string.IsNullOrWhiteSpace(newName))
                    return BadRequest(new { message = "Name is required" });

                // Check uniqueness excluding current department (case-insensitive)
                var exists = await _context.Departments.AnyAsync(d => d.Id != id && d.Name.ToLower() == newName.ToLower());
                if (exists)
                    return Conflict(new { message = "Department with this name already exists" });

                department.Name = newName;
            }

            department.Capacity = request.Capacity ?? department.Capacity;
            department.Price = request.Price ?? department.Price;
            department.Description = request.Description ?? department.Description;
            if (request.Image != null)
            {
                var validation = ValidateImageFile(request.Image);
                if (validation != null)
                    return validation;

                department.Image = await SaveImageAsync(request.Image, "uploads/departments", department.Image);
            }

            _context.Departments.Update(department);
            _context.Logs.Add(new Log
            {
                TableName = "Departments",
                Action = "Update",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = department.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(department);
        }

        // Admin only: Delete department (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var department = await _context.Departments.FindAsync(id);
            if (department == null)
                return NotFound();

            department.IsDeleted = true;
            _context.Departments.Update(department);
            _context.Logs.Add(new Log
            {
                TableName = "Departments",
                Action = "Delete",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = department.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Admin only: Restore deleted department
        [HttpPost("{id}/restore")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RestoreDepartment(int id)
        {
            var department = await _context.Departments.FindAsync(id);
            if (department == null)
                return NotFound();
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            if (!department.IsDeleted)
                return BadRequest(new { message = "Department is not deleted" });

            department.IsDeleted = false;
            _context.Departments.Update(department);
            _context.Logs.Add(new Log
            {
                TableName = "Departments",
                Action = "Restore",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = department.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(department);
        }

        // Admin/Staff: Upload department image (multipart/form-data)
        [HttpPost("{id}/image")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> UploadDepartmentImage(int id, IFormFile image)
        {
            var validation = ValidateImageFile(image);
            if (validation != null)
                return validation;
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var department = await _context.Departments.FindAsync(id);
            if (department == null || department.IsDeleted)
                return NotFound();

            var imagePath = await SaveImageAsync(image, "uploads/departments", department.Image);
            department.Image = imagePath;

            _context.Departments.Update(department);
            _context.Logs.Add(new Log
            {
                TableName = "Departments",
                Action = "UpdateImage",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = department.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(new { image = department.Image });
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

    public class CreateDepartmentRequest
    {
        public string Name { get; set; } = string.Empty;
        public float Capacity { get; set; }
        public float Price { get; set; }
        public string Description { get; set; } = string.Empty;
        public IFormFile? Image { get; set; }
    }

    public class UpdateDepartmentRequest
    {
        public string? Name { get; set; }
        public float? Capacity { get; set; }
        public float? Price { get; set; }
        public string? Description { get; set; }
        public IFormFile? Image { get; set; }
    }
}
