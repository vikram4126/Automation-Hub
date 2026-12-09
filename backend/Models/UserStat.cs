using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class UserStat
{
    public int Id { get; set; }

    [Required]
    public string Name { get; set; } = string.Empty;

    public string Role { get; set; } = "Developer";
    public int Points { get; set; }
    public int Apps { get; set; }
    public int Flows { get; set; }
    public double HrsSaved { get; set; }
    public string Title { get; set; } = "Innovator";
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
}
