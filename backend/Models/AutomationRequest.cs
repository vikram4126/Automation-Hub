using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class AutomationRequest
{
    public int Id { get; set; }

    [Required]
    public string RequestCode { get; set; } = string.Empty;

    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Desc { get; set; } = string.Empty;

    public string? CurrentSteps { get; set; }
    public string RequestType { get; set; } = "New Request";
    public string? ParentRequestCode { get; set; }
    public string? WhyNotEnough { get; set; }

    public string Category { get; set; } = "Power Automate";
    public string? TechnologiesUsed { get; set; }
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "open"; // open, picked, dev, test, done, duplicate

    public double Hours { get; set; }
    public string DateLabel { get; set; } = string.Empty;
    public string SubmittedBy { get; set; } = "Rahul Sharma";
    public string Dept { get; set; } = "Operations";
    public string Frequency { get; set; } = "Monthly";

    public double TimeBeforeHrs { get; set; }
    public string TimeBeforeLabel { get; set; } = string.Empty;
    public double? TimeAfterHrs { get; set; }
    public string TimeAfterLabel { get; set; } = "TBD";

    public string? IdealSolution { get; set; }
    public string? Benefits { get; set; }
    public int Attachments { get; set; }

    public string AiTech { get; set; } = "Power Automate + SharePoint";
    public string AiComp { get; set; } = "Medium";
    public string AiTime { get; set; } = "2-3 Weeks";

    public bool IsPotentialDuplicate { get; set; }
    public string? DuplicateOf { get; set; }
    public string? DupJustification { get; set; }
    public string? RedirectDetails { get; set; }

    public string? PickedBy { get; set; }
    public bool IsApproved { get; set; } = true;
    public string? ApprovedAt { get; set; }

    public int Progress { get; set; }
    public string Deadline { get; set; } = "TBD";
    public string? ProgressNotes { get; set; }

    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

    public List<RequestTeamMember> Team { get; set; } = new();
}

public class RequestTeamMember
{
    public int Id { get; set; }
    public int AutomationRequestId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Share { get; set; } = 100;
}
