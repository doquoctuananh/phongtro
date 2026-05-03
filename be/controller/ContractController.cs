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
    public class ContractController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public ContractController(ApplicationDbContext context)
        {
            _context = context;
        }

        // All roles: Get contracts (students see only their own)
        [HttpGet]
        public async Task<IActionResult> GetContracts()
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;

            IQueryable<Contract> query = _context.Contracts.Include(c => c.User).Include(c => c.Department);

            if (userRole == "Student" && !string.IsNullOrEmpty(userId))
            {
                query = query.Where(c => c.UserId == int.Parse(userId));
            }

            var contracts = await query.Where(c => !c.IsDeleted).ToListAsync();
            return Ok(contracts);
        }

        // Student only: Get own contracts
        [HttpGet("me")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> GetMyContracts()
        {
            var userIdClaim = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
                return Unauthorized();

            var contracts = await _context.Contracts
                .Include(c => c.User)
                .Include(c => c.Department)
                .Where(c => c.UserId == userId && !c.IsDeleted)
                .OrderByDescending(c => c.CreatedAt)
                .ToListAsync();

            return Ok(contracts);
        }

        // Admin/Staff: Search contracts by separate fields
        [HttpGet("search")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> SearchContracts(
            [FromQuery] string? roomName = null,
            [FromQuery] string? studentName = null,
            [FromQuery] string? studentCode = null,
            [FromQuery] DateTime? startDate = null, 
            [FromQuery] DateTime? endDate = null, 
            [FromQuery] int page = 1, 
            [FromQuery] int limit = 8)
        {
            // Validate pagination parameters
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;
            if (limit > 100) limit = 100; // Max limit for performance

            var skip = (page - 1) * limit;

            // Build search query
            IQueryable<Contract> query = _context.Contracts
                .Include(c => c.User)
                .Include(c => c.Department);

            // Filter by room name
            if (!string.IsNullOrWhiteSpace(roomName))
            {
                var normalizedRoomName = roomName.Trim().ToLower();
                query = query.Where(c => c.Department.Name.ToLower().Contains(normalizedRoomName));
            }

            // Filter by student name (tenant)
            if (!string.IsNullOrWhiteSpace(studentName))
            {
                var normalizedStudentName = studentName.Trim().ToLower();
                query = query.Where(c => c.User.Name.ToLower().Contains(normalizedStudentName));
            }

            // Filter by student code (tenant)
            if (!string.IsNullOrWhiteSpace(studentCode))
            {
                var normalizedStudentCode = studentCode.Trim().ToLower();
                query = query.Where(c => c.User.Code.ToLower().Contains(normalizedStudentCode));
            }

            // Apply date filters
            // - startDate only: contracts that start from this date
            // - endDate only: contracts that expire before or on this date
            // - both: contracts with StartDate and TimeExpire inside this range
            if (startDate.HasValue && endDate.HasValue)
            {
                var start = startDate.Value.Date;
                var end = endDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(c => c.StartDate >= start && c.TimeExpire <= end);
            }
            else if (startDate.HasValue)
            {
                var start = startDate.Value.Date;
                query = query.Where(c => c.StartDate >= start);
            }
            else if (endDate.HasValue)
            {
                var end = endDate.Value.Date.AddDays(1).AddTicks(-1);
                query = query.Where(c => c.TimeExpire <= end);
            }

            // Get total count
            var totalCount = await query.CountAsync();

            // Get paginated data, ordered by created date descending
            var contracts = await query
                .OrderByDescending(c => c.CreatedAt)
                .Skip(skip)
                .Take(limit)
                .ToListAsync();

            var totalPages = (totalCount + limit - 1) / limit;

            return Ok(new
            {
                data = contracts,
                pagination = new
                {
                    currentPage = page,
                    limit = limit,
                    totalCount = totalCount,
                    totalPages = totalPages,
                    hasNextPage = page < totalPages,
                    hasPreviousPage = page > 1
                }
            });
        }

        // Admin/Staff: Get all contracts with pagination
        [HttpGet("all")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> GetAllContractsPaginated([FromQuery] int page = 1, [FromQuery] int limit = 8)
        {
            // Validate pagination parameters
            if (page < 1) page = 1;
            if (limit < 1) limit = 8;
            if (limit > 100) limit = 100; // Max limit for performance

            var skip = (page - 1) * limit;

            // Get total count
            var totalCount = await _context.Contracts
                .CountAsync();

            // Get paginated data
            var contracts = await _context.Contracts
                .Include(c => c.User)
                .Include(c => c.Department)
                .OrderByDescending(c => c.CreatedAt)
                .Skip(skip)
                .Take(limit)
                .ToListAsync();

            var totalPages = (totalCount + limit - 1) / limit;

            return Ok(new
            {
                data = contracts,
                pagination = new
                {
                    currentPage = page,
                    limit = limit,
                    totalCount = totalCount,
                    totalPages = totalPages,
                    hasNextPage = page < totalPages,
                    hasPreviousPage = page > 1
                }
            });
        }

        // Get contract details
        [HttpGet("{id}")]
        public async Task<IActionResult> GetContract(int id)
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;

            var contract = await _context.Contracts
                .Include(c => c.User)
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (contract == null || contract.IsDeleted)
                return NotFound();

            // Students can only see their own contracts
            if (userRole == "Student" && contract.UserId != int.Parse(userId!))
                return Forbid();

            return Ok(contract);
        }

        // Admin/Staff: Check if user can create contract (returns user info + existing contract status)
        [HttpGet("check-user/{userId}")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> CheckUserForContract(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null || user.IsDeleted)
                return NotFound(new { message = "User not found" });

            // Check for active contracts and expire any that passed TimeExpire
            var actorId = User.FindFirst("UserId")?.Value;
            var now = DateTime.Now;

            var activeContracts = await _context.Contracts
                .Include(c => c.Department)
                .Where(c => c.UserId == userId && !c.IsDeleted && c.Status == "Active")
                .ToListAsync();

            if (activeContracts.Any())
            {
                // Expire contracts that have passed TimeExpire
                var toExpire = activeContracts.Where(c => c.TimeExpire <= now).ToList();
                if (toExpire.Any())
                {
                    foreach (var ex in toExpire)
                    {
                        ex.Status = "Expired";
                        ex.UpdatedAt = now;
                        _context.Contracts.Update(ex);

                        if (!string.IsNullOrEmpty(actorId) && int.TryParse(actorId, out var aId))
                        {
                            _context.Logs.Add(new Log
                            {
                                TableName = "Contracts",
                                Action = "Expire",
                                ActionTime = now.ToString("yyyy-MM-dd HH:mm:ss"),
                                RecordId = ex.Id,
                                UserId = aId
                            });
                        }
                    }
                    await _context.SaveChangesAsync();
                }

                // Re-query for any still-active, unexpired contract
                var valid = await _context.Contracts
                    .Include(c => c.Department)
                    .FirstOrDefaultAsync(c => c.UserId == userId && !c.IsDeleted && c.Status == "Active" && c.TimeExpire > now);

                if (valid != null)
                    return Ok(new
                    {
                        user = new { user.Id, user.Code, user.Name, user.Email, user.Role },
                        hasActiveContract = true,
                        contract = new
                        {
                            id = valid.Id,
                            departmentId = valid.DepartmentId,
                            departmentName = valid.Department?.Name,
                            timeExpire = valid.TimeExpire
                        },
                        message = "User already has an active, unexpired contract"
                    });
            }

            return Ok(new
            {
                user = new { user.Id, user.Code, user.Name, user.Email, user.Role },
                hasActiveContract = false,
                message = "User can create new contract"
            });
        }

        // Admin/Staff: Create contract
        [HttpPost]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> CreateContract([FromBody] CreateContractRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            // Validate user exists and not deleted
            var user = await _context.Users.FindAsync(request.UserId);
            if (user == null || user.IsDeleted)
                return BadRequest(new { message = "User not found or deleted" });

            // Check if user already has active contract
            var existingContract = await _context.Contracts
                .FirstOrDefaultAsync(c => c.UserId == request.UserId && !c.IsDeleted && c.Status == "Active");
            if (existingContract != null)
                return Conflict(new { message = "User already has an active contract" });

            // Validate department exists
            var department = await _context.Departments.FindAsync(request.DepartmentId);
            if (department == null || department.IsDeleted)
                return BadRequest(new { message = "Department not found or deleted" });

            // Check if department already has another active, unexpired contract
            var now = DateTime.Now;
            var existingDepartmentContract = await _context.Contracts
                .FirstOrDefaultAsync(c => c.DepartmentId == request.DepartmentId
                    && !c.IsDeleted
                    && c.Status == "Active"
                    && c.TimeExpire > now);

            if (existingDepartmentContract != null)
                return Conflict(new 
                { 
                    message = "Phòng này đã được thuê bởi người khác",
                    departmentId = request.DepartmentId,
                    occupiedByUserId = existingDepartmentContract.UserId
                });

            var contract = new Contract
            {
                UserId = request.UserId,
                DepartmentId = request.DepartmentId,
                Name = request.Name,
                PriceWater = request.PriceWater,
                PriceElectric = request.PriceElectric,
                PriceOtherServices = request.PriceOtherServices,
                StartDate = request.StartDate,
                TimeExpire = request.TimeExpire,
                Status = "Active",
                Deposit = request.Deposit,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            };

            _context.Contracts.Add(contract);
            await _context.SaveChangesAsync();

            _context.Logs.Add(new Log
            {
                TableName = "Contracts",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = contract.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            // return CreatedAtAction(nameof(GetContract), new { id = contract.Id }, contract);
            return CreatedAtAction(nameof(GetContract), new { id = contract.Id }, new 
                { 
                    id = contract.Id, 
                    userId = contract.UserId,
                    status = contract.Status,
                    message = "Tạo hợp đồng thành công"
                });
        }

        // Admin/Staff: Update contract
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> UpdateContract(int id, [FromBody] UpdateContractRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var contract = await _context.Contracts.FindAsync(id);
            if (contract == null || contract.IsDeleted)
                return NotFound();

            var now = DateTime.Now;

            // Check if changing department/room
            if (request.DepartmentId.HasValue && request.DepartmentId != contract.DepartmentId)
            {
                var newDepartment = await _context.Departments.FindAsync(request.DepartmentId);
                if (newDepartment == null || newDepartment.IsDeleted)
                    return BadRequest(new { message = "Department not found or deleted" });

                // Check if new department already has another active, unexpired contract
                var existingContractInDepartment = await _context.Contracts
                    .FirstOrDefaultAsync(c => c.DepartmentId == request.DepartmentId 
                        && !c.IsDeleted 
                        && c.Status == "Active" 
                        && c.TimeExpire > now
                        && c.Id != contract.Id);

                if (existingContractInDepartment != null)
                {
                    return Conflict(new 
                    { 
                        message = "Phòng này đã được thuê bởi người khác",
                        departmentId = request.DepartmentId,
                        occupiedByUserId = existingContractInDepartment.UserId
                    });
                }

                contract.DepartmentId = request.DepartmentId.Value;
            }

            contract.Name = request.Name ?? contract.Name;
            contract.PriceWater = request.PriceWater ?? contract.PriceWater;
            contract.PriceElectric = request.PriceElectric ?? contract.PriceElectric;
            contract.PriceOtherServices = request.PriceOtherServices ?? contract.PriceOtherServices;
            contract.Status = request.Status ?? contract.Status;
            
            // Update TimeExpire if provided
            if (request.TimeExpire.HasValue)
                contract.TimeExpire = request.TimeExpire.Value;

            contract.UpdatedAt = DateTime.Now;

            _context.Contracts.Update(contract);
            _context.Logs.Add(new Log
            {
                TableName = "Contracts",
                Action = "Update",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = contract.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(contract);
        }

        // Admin only: Delete contract (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteContract(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var contract = await _context.Contracts.FindAsync(id);
            if (contract == null)
                return NotFound();

            contract.IsDeleted = true;
            contract.Status = "Cancelled";
            contract.UpdatedAt = DateTime.Now;
            _context.Contracts.Update(contract);
            _context.Logs.Add(new Log
            {
                TableName = "Contracts",
                Action = "Delete",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = contract.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // Admin only: Restore soft-deleted contract
        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RestoreContract(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var contract = await _context.Contracts.FindAsync(id);
            if (contract == null)
                return NotFound();

            if (!contract.IsDeleted)
                return BadRequest(new { message = "Contract is not deleted" });

            var now = DateTime.Now;

            // Prevent restore if this room is already rented by another active, unexpired contract
            var occupiedContract = await _context.Contracts
                .FirstOrDefaultAsync(c => c.DepartmentId == contract.DepartmentId
                    && !c.IsDeleted
                    && c.Status == "Active"
                    && c.TimeExpire > now
                    && c.Id != contract.Id);

            if (occupiedContract != null)
            {
                return Conflict(new
                {
                    message = "Khong the khoi phuc hop dong vi phong da co nguoi thue",
                    departmentId = contract.DepartmentId,
                    occupiedByUserId = occupiedContract.UserId,
                    occupiedContractId = occupiedContract.Id
                });
            }

            contract.IsDeleted = false;
            contract.Status = "Active";
            contract.UpdatedAt = now;

            _context.Contracts.Update(contract);
            _context.Logs.Add(new Log
            {
                TableName = "Contracts",
                Action = "Restore",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = contract.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = contract.Id,
                isDeleted = contract.IsDeleted,
                status = contract.Status,
                message = "Khôi phục hợp đồng thành công"
            });
        }
    }

    public class CreateContractRequest
    {
        public int UserId { get; set; }
        public int DepartmentId { get; set; }
        public string Name { get; set; } = string.Empty;
        public float PriceWater { get; set; }
        public float PriceElectric { get; set; }
        public float PriceOtherServices { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime TimeExpire { get; set; }
        public float Deposit { get; set; }
    }

    public class UpdateContractRequest
    {
        public string? Name { get; set; }
        public float? PriceWater { get; set; }
        public float? PriceElectric { get; set; }
        public float? PriceOtherServices { get; set; }
        public string? Status { get; set; }
        public int? DepartmentId { get; set; }
        public DateTime? TimeExpire { get; set; }
    }
}
