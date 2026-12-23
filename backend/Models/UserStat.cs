using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class UserStat
{
    public int Id { get; set; }

    [Required]
    public string Name { get; set; } = string.Empty;

    public string? EmpId { get; set; }
    public string? Username { get; set; }
    public string? Email { get; set; }
    public string Department { get; set; } = "Operations";
    public string? Designation { get; set; }
    public string? JobRole { get; set; }
    public string? Location { get; set; }
    public string? ManagerName { get; set; }
    public string? ManagerEmail { get; set; }

    // AppRole: Employee | Developer | Leadership | System Admin
    public string Role { get; set; } = "Employee";

    public string PasswordHash { get; set; } = string.Empty;
    public bool MustChangePassword { get; set; } = true;

    public int Points { get; set; }
    public int Apps { get; set; }
    public int Flows { get; set; }
    public double HrsSaved { get; set; }
    public string Title { get; set; } = "Innovator";
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;
}
