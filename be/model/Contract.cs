namespace be.model
{
    public class Contract
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int DepartmentId { get; set; }
        public string Name { get; set; } = string.Empty;
        public float PriceWater { get; set; }
        public float PriceElectric { get; set; }
        public float PriceOtherServices { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime TimeExpire { get; set; }
        public string Status { get; set; } = "Active"; // Active, Expired, Terminated
        public float Deposit { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime UpdatedAt { get; set; } = DateTime.Now;
        public bool IsDeleted { get; set; } = false;

        // Foreign keys
        public virtual User? User { get; set; }
        public virtual Department? Department { get; set; }
        public virtual ICollection<Invoice>? Invoices { get; set; }
    }
}
