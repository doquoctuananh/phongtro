using be.config;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace be.controller
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Staff")]
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

       public DashboardController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Dashboard/users
        // Returns total users (IsDeleted = false), staff count and student count
        [HttpGet("users")]
        public async Task<IActionResult> GetUserStats()
        {
            var totalUsers = await _context.Users.CountAsync(u => !u.IsDeleted);
            var totalStaff = await _context.Users.CountAsync(u => !u.IsDeleted && u.Role == "Staff");
            var totalStudents = await _context.Users.CountAsync(u => !u.IsDeleted && u.Role == "Student");

            return Ok(new { totalUsers, totalStaff, totalStudents });
        }

        // GET: api/Dashboard/staff
        [HttpGet("staff")]
        public async Task<IActionResult> GetStaffStats()
        {
            var totalStaff = await _context.Users.CountAsync(u => !u.IsDeleted && u.Role == "Staff");
            return Ok(new { totalStaff });
        }

        // GET: api/Dashboard/students
        [HttpGet("students")]
        public async Task<IActionResult> GetStudentStats()
        {
            var totalStudents = await _context.Users.CountAsync(u => !u.IsDeleted && u.Role == "Student");
            return Ok(new { totalStudents });
        }

        // GET: api/Dashboard/departments
        [HttpGet("departments")]
        public async Task<IActionResult> GetDepartmentStats()
        {
            var totalDepartments = await _context.Departments.CountAsync(d => !d.IsDeleted);
            return Ok(new { totalDepartments });
        }

        // GET: api/Dashboard/contracts
        [HttpGet("contracts")]
        public async Task<IActionResult> GetContractStats()
        {
            var totalContracts = await _context.Contracts.CountAsync(c => !c.IsDeleted);
            var activeContracts = await _context.Contracts.CountAsync(c => !c.IsDeleted && c.Status == "Active");
            var expiredContracts = await _context.Contracts.CountAsync(c => !c.IsDeleted && c.Status == "Expired");
            return Ok(new { totalContracts, activeContracts, expiredContracts });
        }

        // GET: api/Dashboard/invoices
        [HttpGet("invoices")]
        public async Task<IActionResult> GetInvoiceStats()
        {
            var totalInvoices = await _context.Invoices.CountAsync(i => !i.IsDeleted);
            var totalAmount = await _context.Invoices.Where(i => !i.IsDeleted).SumAsync(i => (decimal?)i.Total) ?? 0m;
            return Ok(new { totalInvoices, totalAmount });
        }
    }
}
