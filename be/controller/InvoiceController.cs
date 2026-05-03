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
    public class InvoiceController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public InvoiceController(ApplicationDbContext context)
        {
            _context = context;
        }

        // All roles: Get invoices (students see only their own)
        [HttpGet]
        public async Task<IActionResult> GetInvoices([FromQuery] int page = 1)
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;
            const int limit = 8;

            if (page < 1) page = 1;
            var skip = (page - 1) * limit;

            IQueryable<Invoice> query = _context.Invoices.Include(i => i.Contract).ThenInclude(c => c!.User);

            IQueryable<Invoice> filteredQuery = query;
            if (userRole == "Student")
            {
                if (string.IsNullOrEmpty(userId) || !int.TryParse(userId, out var studentId))
                    return Unauthorized();

                filteredQuery = query.Where(i => i.Contract != null && i.Contract.UserId == studentId && !i.IsDeleted);
            }

            var totalCount = await filteredQuery.CountAsync();

            var invoices = await filteredQuery
                .OrderByDescending(i => i.CreatedAt)
                .Skip(skip)
                .Take(limit)
                .ToListAsync();

            var totalPages = (totalCount + limit - 1) / limit;

            return Ok(new
            {
                data = invoices,
                pagination = new
                {
                    currentPage = page,
                    limit,
                    totalCount,
                    totalPages,
                    hasNextPage = page < totalPages,
                    hasPreviousPage = page > 1
                }
            });
        }

        // Get invoice details
        [HttpGet("{id}")]
        public async Task<IActionResult> GetInvoice(int id)
        {
            var userRole = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
            var userId = User.FindFirst("UserId")?.Value;

            var invoice = await _context.Invoices
                .Include(i => i.Contract)
                .FirstOrDefaultAsync(i => i.Id == id);

            if (invoice == null || invoice.IsDeleted)
                return NotFound();

            if (userRole == "Student" && invoice.Contract!.UserId != int.Parse(userId!))
                return Forbid();

            return Ok(invoice);
        }

        // Student: Create own invoice from contract + meter usage
        [HttpPost("student-create")]
        [Authorize(Roles = "Student")]
        public async Task<IActionResult> CreateInvoiceForStudent([FromBody] StudentCreateInvoiceRequest request)
        {
            var actorIdClaim = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorIdClaim) || !int.TryParse(actorIdClaim, out var actorId))
                return Unauthorized();

            if (request.Month < 1 || request.Month > 12)
                return BadRequest(new { message = "Thang khong hop le" });

            if (request.Year < 2000)
                return BadRequest(new { message = "Nam khong hop le" });

            var contract = await _context.Contracts
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.Id == request.ContractId && !c.IsDeleted);

            if (contract == null)
                return NotFound(new { message = "Khong tim thay hop dong" });

            if (contract.UserId != actorId)
                return Forbid();

            var duplicateExists = await _context.Invoices
                .Include(i => i.Contract)
                .AnyAsync(i => !i.IsDeleted
                    && i.ContractId == request.ContractId
                    && i.Month == request.Month
                    && i.Year == request.Year
                    && i.Contract!.UserId == actorId);

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "Da nhap roi",
                    details = "Hoa don thang/nam nay cua user va hop dong nay da ton tai"
                });
            }

            var invoice = BuildInvoiceFromContract(contract, request.Month, request.Year, request.WaterMeter, request.ElectricMeter, request.Status);

            _context.Invoices.Add(invoice);
            await _context.SaveChangesAsync();

            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = actorId
            });
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetInvoice), new { id = invoice.Id }, new
            {
                message = "Tao hoa don thanh cong",
                invoice
            });
        }

        // Admin/Staff: Create invoice by selecting contract
        [HttpPost("admin-staff-create")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> CreateInvoiceForAdminStaff([FromBody] AdminStaffCreateInvoiceRequest request)
        {
            var actorIdClaim = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorIdClaim) || !int.TryParse(actorIdClaim, out var actorId))
                return Unauthorized();

            if (request.Month < 1 || request.Month > 12)
                return BadRequest(new { message = "Thang khong hop le" });

            if (request.Year < 2000)
                return BadRequest(new { message = "Nam khong hop le" });

            var contract = await _context.Contracts
                .Include(c => c.Department)
                .FirstOrDefaultAsync(c => c.Id == request.ContractId && !c.IsDeleted);

            if (contract == null)
                return NotFound(new { message = "Khong tim thay hop dong" });

            if (request.UserId.HasValue && request.UserId.Value != contract.UserId)
            {
                return BadRequest(new { message = "UserId khong khop voi hop dong" });
            }

            var targetUserId = request.UserId ?? contract.UserId;
            var duplicateExists = await _context.Invoices
                .Include(i => i.Contract)
                .AnyAsync(i => !i.IsDeleted
                    && i.ContractId == request.ContractId
                    && i.Month == request.Month
                    && i.Year == request.Year
                    && i.Contract!.UserId == targetUserId);

            if (duplicateExists)
            {
                return Conflict(new
                {
                    message = "Da nhap roi",
                    details = "Hoa don thang/nam nay cua user va hop dong nay da ton tai"
                });
            }

            var invoice = BuildInvoiceFromContract(contract, request.Month, request.Year, request.WaterMeter, request.ElectricMeter, request.Status);

            _context.Invoices.Add(invoice);
            await _context.SaveChangesAsync();

            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "Create",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = actorId
            });
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetInvoice), new { id = invoice.Id }, new
            {
                message = "Tao hoa don thanh cong",
                invoice
            });
        }

        private static Invoice BuildInvoiceFromContract(
            Contract contract,
            int month,
            int year,
            float waterMeter,
            float electricMeter,
            string? status)
        {
            var roomPrice = contract.Department?.Price ?? 0;
            var totalWater = waterMeter * contract.PriceWater;
            var totalElectric = electricMeter * contract.PriceElectric;
            var otherServiceFee = contract.PriceOtherServices;

            return new Invoice
            {
                ContractId = contract.Id,
                Month = month,
                Year = year,
                WaterMeter = waterMeter,
                ElectricMeter = electricMeter,
                MoneyWater = contract.PriceWater,
                MoneyElectric = contract.PriceElectric,
                MoneyService = otherServiceFee,
                TotalWater = totalWater,
                TotalElectric = totalElectric,
                Total = totalWater + totalElectric + otherServiceFee + roomPrice,
                Status = string.IsNullOrWhiteSpace(status) ? "Unpaid" : status,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            };
        }

        // Admin/Staff: Update invoice
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> UpdateInvoice(int id, [FromBody] UpdateInvoiceRequest request)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var invoice = await _context.Invoices.FindAsync(id);
            if (invoice == null || invoice.IsDeleted)
                return NotFound();

            invoice.WaterMeter = request.WaterMeter ?? invoice.WaterMeter;
            invoice.ElectricMeter = request.ElectricMeter ?? invoice.ElectricMeter;
            invoice.MoneyWater = request.MoneyWater ?? invoice.MoneyWater;
            invoice.MoneyElectric = request.MoneyElectric ?? invoice.MoneyElectric;
            invoice.MoneyService = request.MoneyService ?? invoice.MoneyService;
            invoice.TotalWater = request.TotalWater ?? invoice.TotalWater;
            invoice.TotalElectric = request.TotalElectric ?? invoice.TotalElectric;
            invoice.Total = invoice.TotalWater + invoice.TotalElectric + invoice.MoneyService;
            invoice.Status = request.Status ?? invoice.Status;
            invoice.UpdatedAt = DateTime.Now;

            _context.Invoices.Update(invoice);
            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "Update",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(invoice);
        }

        // Admin/Staff: Confirm invoice is paid
        [HttpPatch("{id}/mark-paid")]
        [Authorize(Roles = "Admin,Staff")]
        public async Task<IActionResult> MarkInvoiceAsPaid(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var invoice = await _context.Invoices.FindAsync(id);
            if (invoice == null || invoice.IsDeleted)
                return NotFound(new { message = "Khong tim thay hoa don" });

            if (invoice.Status == "Paid")
            {
                return Ok(new
                {
                    message = "Hoa don da o trang thai Paid",
                    invoice
                });
            }

            invoice.Status = "Paid";
            invoice.UpdatedAt = DateTime.Now;

            _context.Invoices.Update(invoice);
            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "MarkPaid",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xac nhan da thanh toan thanh cong",
                invoice
            });
        }

        // Admin only: Restore soft-deleted invoice
        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> RestoreInvoice(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var invoice = await _context.Invoices.FindAsync(id);
            if (invoice == null)
                return NotFound(new { message = "Khong tim thay hoa don" });

            if (!invoice.IsDeleted)
            {
                return Ok(new
                {
                    message = "Hoa don da o trang thai hoat dong",
                    invoice
                });
            }

            invoice.IsDeleted = false;
            invoice.UpdatedAt = DateTime.Now;

            _context.Invoices.Update(invoice);
            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "Restore",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Khoi phuc hoa don thanh cong",
                invoice
            });
        }

        // Admin only: Delete invoice (soft delete)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteInvoice(int id)
        {
            var actorId = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(actorId))
                return Unauthorized();

            var invoice = await _context.Invoices.FindAsync(id);
            if (invoice == null)
                return NotFound();

            invoice.IsDeleted = true;
            invoice.UpdatedAt = DateTime.Now;
            _context.Invoices.Update(invoice);
            _context.Logs.Add(new Log
            {
                TableName = "Invoices",
                Action = "Delete",
                ActionTime = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
                RecordId = invoice.Id,
                UserId = int.Parse(actorId)
            });
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }

    public class StudentCreateInvoiceRequest
    {
        public int ContractId { get; set; }
        public int Month { get; set; }
        public int Year { get; set; }
        public float WaterMeter { get; set; }
        public float ElectricMeter { get; set; }
        public string? Status { get; set; }
    }

    public class AdminStaffCreateInvoiceRequest : StudentCreateInvoiceRequest
    {
        public int? UserId { get; set; }
    }

    public class UpdateInvoiceRequest
    {
        public float? WaterMeter { get; set; }
        public float? ElectricMeter { get; set; }
        public float? MoneyWater { get; set; }
        public float? MoneyElectric { get; set; }
        public float? MoneyService { get; set; }
        public float? TotalWater { get; set; }
        public float? TotalElectric { get; set; }
        public string? Status { get; set; }
    }
}
