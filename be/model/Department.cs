namespace be.model
{
    public class Department
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public float Capacity { get; set; }
        public float Price { get; set; }
        public string Description { get; set; } = string.Empty;
        public string Image { get; set; } = string.Empty;
        public bool IsDeleted { get; set; } = false;

        // Navigation properties
        public virtual ICollection<Contract>? Contracts { get; set; }
    }
}
