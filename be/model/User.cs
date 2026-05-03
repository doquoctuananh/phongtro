namespace be.model
{
    public class User
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = "Student"; // Admin, Staff, Student
        public string Phone { get; set; } = string.Empty;
        public string Image { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime UpdatedAt { get; set; } = DateTime.Now;
        public string Code { get; set; } = string.Empty;
        public bool IsDeleted { get; set; } = false;

        // Navigation properties
        public virtual ICollection<Invoice>? Invoices { get; set; }
        public virtual ICollection<Contract>? Contracts { get; set; }
        public virtual ICollection<Notification>? Notifications { get; set; }
        public virtual ICollection<Log>? Logs { get; set; }
    }
}
