namespace be.model
{
    public class Invoice
    {
        public int Id { get; set; }
        public int ContractId { get; set; }
        public int Month { get; set; }
        public int Year { get; set; }
        public float WaterMeter { get; set; }
        public float ElectricMeter { get; set; }
        public float MoneyWater { get; set; }
        public float MoneyElectric { get; set; }
        public float MoneyService { get; set; }
        public float TotalWater { get; set; }
        public float TotalElectric { get; set; }
        public float Total { get; set; }
        public string Status { get; set; } = "Unpaid";
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime UpdatedAt { get; set; } = DateTime.Now;
        public bool IsDeleted { get; set; } = false;

        // Foreign keys
        public virtual Contract? Contract { get; set; }
    }
}
