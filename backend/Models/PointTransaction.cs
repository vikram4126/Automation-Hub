namespace AutomationHub.Api.Models;

public class PointTransaction
{
    public int Id { get; set; }
    public string UserName { get; set; } = string.Empty;
    public int Points { get; set; }
    public string Category { get; set; } = "General";
    public string ReferenceCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string? AwardedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string FinancialYear { get; set; } = string.Empty;
}
