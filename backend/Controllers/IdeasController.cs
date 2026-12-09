using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class IdeasController : ControllerBase
{
    private readonly AppDbContext _db;

    public IdeasController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var ideas = await _db.Ideas
            .Include(i => i.CommentsList.OrderByDescending(c => c.Id))
            .OrderByDescending(i => i.Id)
            .ToListAsync();

        var result = ideas.Select(MapIdea);
        return Ok(result);
    }

    public record CreateIdeaDto(string Title, string Desc, string? Author, string? Tag);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateIdeaDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title))
            return BadRequest(new { message = "Title is required." });

        var author = string.IsNullOrWhiteSpace(dto.Author) ? "Rahul Sharma" : dto.Author.Trim();
        var idea = new Idea
        {
            Title = dto.Title.Trim(),
            Desc = (dto.Desc ?? string.Empty).Trim(),
            Author = author,
            Tag = string.IsNullOrWhiteSpace(dto.Tag) ? "New" : dto.Tag.Trim(),
            Votes = 0,
            Approved = false,
            Deployed = false,
            Pts = 10,
            CreatedAt = DateTime.UtcNow
        };

        _db.Ideas.Add(idea);
        await GamificationService.AwardPointsAsync(_db, author, 10);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = idea.Id }, MapIdea(idea));
    }

    [HttpPost("{id:int}/vote")]
    public async Task<IActionResult> Vote(int id)
    {
        var idea = await _db.Ideas.Include(i => i.CommentsList).FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();

        idea.Votes += 1;
        await _db.SaveChangesAsync();
        return Ok(MapIdea(idea));
    }

    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id)
    {
        var idea = await _db.Ideas.Include(i => i.CommentsList).FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();

        if (!idea.Approved)
        {
            idea.Approved = true;
            idea.ApprovedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
            idea.Pts += 50;

            await GamificationService.AwardPointsAsync(_db, idea.Author, 50);

            // Auto-create a linked AutomationRequest if not yet linked
            if (string.IsNullOrEmpty(idea.LinkedRequestCode))
            {
                var nextNum = await _db.Requests.CountAsync() + 25;
                var code = $"REQ-{nextNum:D3}";
                while (await _db.Requests.AnyAsync(r => r.RequestCode == code))
                {
                    nextNum++;
                    code = $"REQ-{nextNum:D3}";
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
                    Dept = "Operations",
                    Frequency = "Weekly",
                    TimeBeforeHrs = 2,
                    TimeBeforeLabel = "2 hrs",
                    TimeAfterLabel = "TBD",
                    AiTech = "Power Automate (Cloud Flow)",
                    AiComp = "Medium",
                    AiTime = "2 Weeks",
                    IsApproved = true,
                    ApprovedAt = idea.ApprovedAt
                });
            }

            await _db.SaveChangesAsync();
        }

        return Ok(MapIdea(idea));
    }

    public record AddCommentDto(string? Author, string Text);

    [HttpPost("{id:int}/comments")]
    public async Task<IActionResult> AddComment(int id, [FromBody] AddCommentDto dto)
    {
        var idea = await _db.Ideas.Include(i => i.CommentsList).FirstOrDefaultAsync(i => i.Id == id);
        if (idea == null) return NotFound();
        if (string.IsNullOrWhiteSpace(dto.Text))
            return BadRequest(new { message = "Comment text is required." });

        idea.CommentsList.Add(new IdeaComment
        {
            IdeaId = id,
            Author = string.IsNullOrWhiteSpace(dto.Author) ? "Rahul Sharma" : dto.Author.Trim(),
            Text = dto.Text.Trim(),
            CreatedLabel = "Just now",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync();
        return Ok(MapIdea(idea));
    }

    private static object MapIdea(Idea i) => new
    {
        i.Id,
        i.Title,
        i.Desc,
        i.Author,
        i.Votes,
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
        i.ApprovedAt,
        i.Deployed,
        i.Pts,
        Status = i.Deployed ? "Deployed" : (i.Approved ? "Approved" : "Pending Review"),
        i.LinkedRequestCode
    };
}
