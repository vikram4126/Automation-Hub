using System.ComponentModel.DataAnnotations;

namespace AutomationHub.Api.Models;

public class Idea
{
    public int Id { get; set; }

    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Desc { get; set; } = string.Empty;

    [Required]
    public string Author { get; set; } = "Rahul Sharma";

    public string? AuthorEmail { get; set; }
    public string? ManagerName { get; set; }

    public int Votes { get; set; }
    public string Tag { get; set; } = "New";
    public bool Approved { get; set; }
    public string? ApprovedBy { get; set; }
    public string? ApprovedAt { get; set; }
    public bool Rejected { get; set; }
    public string? RejectionReason { get; set; }
    public string? RejectedBy { get; set; }
    public string? RejectedAt { get; set; }
    public bool Deployed { get; set; }
    public int Pts { get; set; } = 0;
    public string? LinkedRequestCode { get; set; }
    public string FinancialYear { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<IdeaComment> CommentsList { get; set; } = new();
    public List<IdeaVote> VotesList { get; set; } = new();
}

public class IdeaVote
{
    public int Id { get; set; }
    public int IdeaId { get; set; }
    public string VoterIdentifier { get; set; } = string.Empty;
    public DateTime VotedAt { get; set; } = DateTime.UtcNow;
}

public class IdeaComment
{
    public int Id { get; set; }
    public int IdeaId { get; set; }
    public string Author { get; set; } = "System Admin";
    public string Text { get; set; } = string.Empty;
    public string CreatedLabel { get; set; } = "Just now";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
