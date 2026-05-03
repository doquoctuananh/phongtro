namespace be.model
{
    public class Log
    {
        public int Id { get; set; }
        public string TableName { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty; // Create, Update, Delete
        public string ActionTime { get; set; } = string.Empty;
        // The id of the record acted on in the table (nullable)
        public int? RecordId { get; set; }
        public int UserId { get; set; }

        // Foreign keys
        public virtual User? User { get; set; }
    }
}
