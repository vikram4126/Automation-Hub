using System.Security.Claims;
using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class IdeasController : ControllerBase
{
    private readonly AppDbContext _db;

    public IdeasController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? fy)
    {
        var currentFy = GamificationService.GetCurrentFinancialYear();
        var voterKey = GetVoterKey();
        var query = _db.Ideas
            .Include(i => i.CommentsList.OrderByDescending(c => c.Id))
            .Include(i => i.VotesList)
            .AsQueryable();

        if (!string.Equals(fy, "all", StringComparison.OrdinalIgnoreCase))
        {
            var targetFy = string.IsNullOrWhiteSpace(fy) ? currentFy : fy.Trim();
            query = query.Where(i => i.FinancialYear == targetFy);
        }

        var ideas = await query
            .OrderByDescending(i => i.Id)
            .ToListAsync();

        return Ok(ideas.Select(i => MapIdea(i, voterKey)));
    }

    public record CreateIdeaDto(string Title, string Desc, string? Tag);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateIdeaDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            return BadRequest(new { message = "Title is required." });

        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        UserStat? currentUser = int.TryParse(idClaim, out var uid) ? await _db.UserStats.FindAsync(uid) : null;
        var author = currentUser?.Name ?? User.FindFirstValue(ClaimTypes.Name) ?? "Employee";

        var idea = new Idea
        {
            Title = dto.Title.Trim(),
            Desc = (dto.Desc ?? string.Empty).Trim(),
            Author = author,
            AuthorEmail = currentUser?.Email,
            ManagerName = "Ses Priye",
            Tag = string.IsNullOrWhiteSpace(dto.Tag) ? "New" : dto.Tag.Trim(),
            Votes = 0,
            Approved = false,
            Rejected = false,
            Deployed = false,
            Pts = 0,
            FinancialYear = GamificationService.GetCurrentFinancialYear(),
            CreatedAt = DateTime.UtcNow
        };

        _db.Ideas.Add(idea);
        await _db.SaveChangesAsync();

        var voterKey = GetVoterKey();
        return CreatedAtAction(nameof(GetAll), new { id = idea.Id }, MapIdea(idea, voterKey));
    }

    [HttpPost("{id:int}/vote")]
    public async Task<IActionResult> Vote(int id)
    {
        var idea = await _db.Ideas
            .Include(i => i.CommentsList)
            .Include(i => i.VotesList)
            .FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();
        if (IsArchivedIdea(idea))
            return BadRequest(new { message = $"Ideas in {idea.FinancialYear} are archived and read-only." });

        var voterKey = GetVoterKey();
        if (idea.VotesList.Any(v => v.VoterIdentifier == voterKey))
        {
            return Conflict(new { message = "You have already voted on this idea." });
        }

        idea.VotesList.Add(new IdeaVote
        {
            IdeaId = id,
            VoterIdentifier = voterKey,
            VotedAt = DateTime.UtcNow
        });
        idea.Votes += 1;
        await _db.SaveChangesAsync();
        return Ok(MapIdea(idea, voterKey));
    }

    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id)
    {
        if (!IsCentralApprover())
        {
            return StatusCode(403, new { message = "Only Ses Priye can approve ideas." });
        }

        var idea = await _db.Ideas
            .Include(i => i.CommentsList)
            .Include(i => i.VotesList)
            .FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();
        if (IsArchivedIdea(idea))
            return BadRequest(new { message = $"Ideas in {idea.FinancialYear} are archived and read-only." });

        if (idea.Rejected)
            return BadRequest(new { message = "This idea has already been declined." });

        var approver = "Ses Priye";
        var voterKey = GetVoterKey();

        if (!idea.Approved)
        {
            idea.Approved = true;
            idea.ApprovedBy = approver;
            idea.ApprovedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
            idea.Pts = 50;

            await GamificationService.AwardPointsAsync(
                _db,
                idea.Author,
                50,
                category: "Idea Accepted",
                referenceCode: $"IDEA-{idea.Id}",
                title: idea.Title,
                reason: "Idea accepted by Ses Priye (+50 pts)",
                awardedBy: approver,
                financialYear: idea.FinancialYear);

            if (string.IsNullOrEmpty(idea.LinkedRequestCode))
            {
                var currentFy = string.IsNullOrWhiteSpace(idea.FinancialYear) ? GamificationService.GetCurrentFinancialYear() : idea.FinancialYear;
                var startYr = GamificationService.ParseFyStartYear(currentFy);
                var nextNum = await _db.Requests.CountAsync(r => r.FinancialYear == currentFy) + 1;
                var hasCollisionInOtherFy = await _db.Requests.AnyAsync(r => r.FinancialYear != currentFy && r.RequestCode == "REQ-001");
                var prefix = hasCollisionInOtherFy ? $"REQ-{startYr % 100:D2}" : "REQ";
                var code = $"{prefix}-{nextNum:D3}";
                while (await _db.Requests.AnyAsync(r => r.RequestCode == code))
                {
                    nextNum++;
                    code = $"{prefix}-{nextNum:D3}";
                }

                idea.LinkedRequestCode = code;
                _db.Requests.Add(new AutomationRequest
                {
                    RequestCode = code,
                    Title = idea.Title,
                    Desc = idea.Desc,
                    Category = idea.Tag == "AI/ML" ? "AI Builder" : "Power Automate",
                    Priority = "Medium",
                    Status = "open",
                    Hours = 100,
                    DateLabel = DateTime.Now.ToString("MMM dd"),
                    SubmittedBy = idea.Author,
                    SubmittedByEmail = idea.AuthorEmail,
                    ManagerName = idea.ManagerName,
                    Dept = "Operations",
                    Frequency = "Weekly",
                    TimeBeforeHrs = 2,
                    TimeBeforeLabel = "2 hrs",
                    TimeAfterLabel = "TBD",
                    AiTech = "Power Automate (Cloud Flow)",
                    AiComp = "Medium",
                    AiTime = "2 Weeks",
                    IsApproved = true,
                    ApprovedBy = approver,
                    ApprovedAt = idea.ApprovedAt,
                    FinancialYear = currentFy
                });
            }

            await _db.SaveChangesAsync();
        }

        return Ok(MapIdea(idea, voterKey));
    }

    public record RejectIdeaDto(string? Reason);

    [HttpPost("{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, [FromBody] RejectIdeaDto dto)
    {
        if (!IsCentralApprover())
        {
            return StatusCode(403, new { message = "Only Ses Priye can decline ideas." });
        }

        var idea = await _db.Ideas
            .Include(i => i.CommentsList)
            .Include(i => i.VotesList)
            .FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();
        if (IsArchivedIdea(idea))
            return BadRequest(new { message = $"Ideas in {idea.FinancialYear} are archived and read-only." });

        if (idea.Approved)
            return BadRequest(new { message = "Accepted ideas cannot be declined." });

        if (string.IsNullOrWhiteSpace(dto.Reason) || dto.Reason.Trim().Length < 3)
            return BadRequest(new { message = "Please enter a decline reason (at least 3 characters)." });

        var reason = dto.Reason.Trim();
        idea.Rejected = true;
        idea.Approved = false;
        idea.Pts = 0;
        idea.RejectionReason = reason;
        idea.RejectedBy = "Ses Priye";
        idea.RejectedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");

        await _db.SaveChangesAsync();
        return Ok(MapIdea(idea, GetVoterKey()));
    }

    private bool IsCentralApprover()
    {
        var currentName = User.FindFirstValue(ClaimTypes.Name) ?? string.Empty;
        var currentEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
        return currentName.Equals("Ses Priye", StringComparison.OrdinalIgnoreCase)
            || currentEmail.Equals("sespriye@kpmg.com", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsArchivedIdea(Idea idea) =>
        !string.IsNullOrWhiteSpace(idea.FinancialYear) &&
        !idea.FinancialYear.Equals(GamificationService.GetCurrentFinancialYear(), StringComparison.OrdinalIgnoreCase);

    public record AddCommentDto(string Text);

    [HttpPost("{id:int}/comments")]
    public async Task<IActionResult> AddComment(int id, [FromBody] AddCommentDto dto)
    {
        var idea = await _db.Ideas
            .Include(i => i.CommentsList)
            .Include(i => i.VotesList)
            .FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();
        if (IsArchivedIdea(idea))
            return BadRequest(new { message = $"Ideas in {idea.FinancialYear} are archived and read-only." });
        if (string.IsNullOrWhiteSpace(dto.Text))
            return BadRequest(new { message = "Comment text is required." });

        var author = User.FindFirstValue(ClaimTypes.Name) ?? "User";

        idea.CommentsList.Add(new IdeaComment
        {
            IdeaId = id,
            Author = author,
            Text = dto.Text.Trim(),
            CreatedLabel = "Just now",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        return Ok(MapIdea(idea, GetVoterKey()));
    }

    private string GetVoterKey()
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!string.IsNullOrWhiteSpace(idClaim)) return $"uid:{idClaim}";
        var email = User.FindFirstValue(ClaimTypes.Email);
        if (!string.IsNullOrWhiteSpace(email)) return $"email:{email.ToLowerInvariant()}";
        return $"name:{(User.FindFirstValue(ClaimTypes.Name) ?? "user").ToLowerInvariant()}";
    }

    private static object MapIdea(Idea i, string voterKey) => new
    {
        i.Id,
        i.Title,
        i.Desc,
        i.Author,
        i.AuthorEmail,
        i.ManagerName,
        i.Votes,
        HasVoted = i.VotesList.Any(v => v.VoterIdentifier == voterKey),
        Comments = i.CommentsList.Count,
        CommentsList = i.CommentsList.OrderByDescending(c => c.Id).Select(c => new
        {
            c.Id,
            c.Author,
            c.Text,
            c.CreatedLabel
        }),
        i.Tag,
        i.Approved,
        i.ApprovedBy,
        i.ApprovedAt,
        i.Rejected,
        i.RejectionReason,
        i.RejectedBy,
        i.RejectedAt,
        i.Deployed,
        i.Pts,
        Status = i.Rejected ? "Declined" : (i.Deployed ? "Deployed" : (i.Approved ? "Approved" : "Pending Review")),
        i.LinkedRequestCode,
        i.FinancialYear,
        i.CreatedAt
    };
}
