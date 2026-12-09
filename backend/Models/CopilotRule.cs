using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class CopilotRule
{
    public int Id { get; set; }

    [Required]
    public string RuleName { get; set; } = string.Empty;

    [Required]
    public string Keywords { get; set; } = string.Empty; // comma-separated

    public string RuleType { get; set; } = "TechRecommendation"; // TechRecommendation | DuplicateCheck
    public string? ProjectName { get; set; }
    public string? OriginalDeveloper { get; set; }
    public string? OriginalRequestRef { get; set; }

    public string SuggestedTech { get; set; } = "Power Automate + SharePoint";
    public string Complexity { get; set; } = "Medium";
    public string Timeline { get; set; } = "2-3 Weeks";
    public string Message { get; set; } = string.Empty;
}
