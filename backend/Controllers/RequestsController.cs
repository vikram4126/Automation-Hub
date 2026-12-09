using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RequestsController : ControllerBase
{
    private readonly AppDbContext _db;

    public RequestsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? submittedBy, [FromQuery] string? pickedBy, [FromQuery] string? status, [FromQuery] string? priority)
    {
        var query = _db.Requests.Include(r => r.Team).AsQueryable();

        if (!string.IsNullOrWhiteSpace(submittedBy))
            query = query.Where(r => r.SubmittedBy.ToLower() == submittedBy.ToLower());

        if (!string.IsNullOrWhiteSpace(pickedBy))
        {
            var normalized = pickedBy.Split('(')[0].Trim().ToLower();
            query = query.Where(r =>
                (r.PickedBy != null && r.PickedBy.ToLower().Contains(normalized)) ||
                r.Team.Any(t => t.Name.ToLower().Contains(normalized)));
        }

        if (!string.IsNullOrWhiteSpace(status) && status != "All")
            query = query.Where(r => r.Status == status);

        if (!string.IsNullOrWhiteSpace(priority) && priority != "All")
            query = query.Where(r => r.Priority == priority);

        var items = await query.OrderByDescending(r => r.Id).ToListAsync();
        return Ok(items.Select(MapRequest));
    }

    public record CreateRequestDto(
        string? Title,
        string Desc,
        string? CurrentSteps,
        string? RequestType,
        string? ParentRequestCode,
        string? WhyNotEnough,
        string? Category,
        string? Priority,
        string? Dept,
        string? Frequency,
        double TimeBeforeHrs,
        string? IdealSolution,
        string? Benefits,
        int Attachments,
        string? AiTech,
        string? AiComp,
        string? AiTime,
        bool IsPotentialDuplicate,
        string? DuplicateOf,
        string? SubmittedBy,
        string? AutoAssignTo
    );

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Desc))
            return BadRequest(new { message = "Description is required." });

        var nextNum = await _db.Requests.CountAsync() + 25;
        var code = $"REQ-{nextNum:D3}";
        while (await _db.Requests.AnyAsync(r => r.RequestCode == code))
        {
            nextNum++;
            code = $"REQ-{nextNum:D3}";
        }

        var freq = string.IsNullOrWhiteSpace(dto.Frequency) ? "Monthly" : dto.Frequency;
        var annualHours = Math.Round(dto.TimeBeforeHrs * GamificationService.GetFrequencyMultiplier(freq), 0);

        var derivedTitle = !string.IsNullOrWhiteSpace(dto.Title)
            ? dto.Title.Trim()
            : dto.Desc.Trim().Length > 48
                ? dto.Desc.Trim()[..45] + "..."
                : dto.Desc.Trim();

        var isEnhancement = dto.RequestType == "enhancement" || dto.RequestType == "Enhancement Request";
        var assignedDev = isEnhancement && !string.IsNullOrWhiteSpace(dto.AutoAssignTo) ? dto.AutoAssignTo : null;

        var req = new AutomationRequest
        {
            RequestCode = code,
            Title = derivedTitle,
            Desc = dto.Desc.Trim(),
            CurrentSteps = dto.CurrentSteps,
            RequestType = isEnhancement ? "Enhancement Request" : "New Request",
            ParentRequestCode = dto.ParentRequestCode,
            WhyNotEnough = dto.WhyNotEnough,
            Category = string.IsNullOrWhiteSpace(dto.Category) ? (dto.AiTech ?? "Power Automate") : dto.Category,
            Priority = string.IsNullOrWhiteSpace(dto.Priority) ? "Medium" : dto.Priority,
            Status = string.IsNullOrEmpty(assignedDev) ? "open" : "picked",
            Hours = annualHours,
            DateLabel = DateTime.Now.ToString("MMM dd"),
            SubmittedBy = string.IsNullOrWhiteSpace(dto.SubmittedBy) ? "Rahul Sharma" : dto.SubmittedBy.Trim(),
            Dept = string.IsNullOrWhiteSpace(dto.Dept) ? "Operations" : dto.Dept,
            Frequency = freq,
            TimeBeforeHrs = dto.TimeBeforeHrs,
            TimeBeforeLabel = $"{dto.TimeBeforeHrs} hrs",
            TimeAfterLabel = "TBD",
            IdealSolution = dto.IdealSolution,
            Benefits = dto.Benefits,
            Attachments = dto.Attachments,
            AiTech = string.IsNullOrWhiteSpace(dto.AiTech) ? "Power Automate + SharePoint" : dto.AiTech,
            AiComp = string.IsNullOrWhiteSpace(dto.AiComp) ? "Medium" : dto.AiComp,
            AiTime = string.IsNullOrWhiteSpace(dto.AiTime) ? "2-3 Weeks" : dto.AiTime,
            IsPotentialDuplicate = dto.IsPotentialDuplicate && !isEnhancement,
            DuplicateOf = dto.DuplicateOf,
            PickedBy = assignedDev,
            IsApproved = true,
            ApprovedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt"),
            SubmittedAt = DateTime.UtcNow
        };

        if (!string.IsNullOrEmpty(assignedDev))
        {
            req.Team.Add(new RequestTeamMember { Name = assignedDev, Share = 100 });
        }

        _db.Requests.Add(req);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = req.Id }, MapRequest(req));
    }

    public record PickRequestDto(string DeveloperName, string? DupJustification);

    [HttpPost("{code}/pick")]
    public async Task<IActionResult> Pick(string code, [FromBody] PickRequestDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        var dev = string.IsNullOrWhiteSpace(dto.DeveloperName) ? "Vikram (Dev)" : dto.DeveloperName.Trim();
        req.PickedBy = dev;
        req.Status = "picked";
        req.DupJustification = dto.DupJustification;
        req.Progress = Math.Max(req.Progress, 10);

        if (!req.Team.Any())
        {
            req.Team.Add(new RequestTeamMember { AutomationRequestId = req.Id, Name = dev, Share = 100 });
        }

        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    [HttpPost("{code}/approve")]
    public async Task<IActionResult> Approve(string code)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        req.IsApproved = true;
        req.ApprovedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    public record RedirectDto(string? RedirectDetails);

    [HttpPost("{code}/redirect")]
    public async Task<IActionResult> RedirectExisting(string code, [FromBody] RedirectDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        req.Status = "duplicate";
        req.RedirectDetails = dto.RedirectDetails;
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    [HttpPost("{code}/close-duplicate")]
    public async Task<IActionResult> CloseDuplicate(string code)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        req.Status = "duplicate";
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    public record AddTeammateDto(string Name, int Share);

    [HttpPost("{code}/team")]
    public async Task<IActionResult> AddTeammate(string code, [FromBody] AddTeammateDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Share <= 0 || dto.Share >= 100)
            return BadRequest(new { message = "Valid teammate name and share (1-99) required." });

        var lead = req.Team.FirstOrDefault(m => m.Name == req.PickedBy) ?? req.Team.FirstOrDefault();
        if (lead != null)
        {
            lead.Share = Math.Max(1, lead.Share - dto.Share);
        }

        req.Team.Add(new RequestTeamMember
        {
            AutomationRequestId = req.Id,
            Name = dto.Name.Trim(),
            Share = dto.Share
        });

        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    [HttpDelete("{code}/team/{memberName}")]
    public async Task<IActionResult> RemoveTeammate(string code, string memberName)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        var decoded = Uri.UnescapeDataString(memberName);
        if (decoded == req.PickedBy)
            return BadRequest(new { message = "Cannot remove primary lead." });

        var member = req.Team.FirstOrDefault(m => m.Name == decoded);
        if (member == null) return NotFound();

        var lead = req.Team.FirstOrDefault(m => m.Name == req.PickedBy);
        if (lead != null) lead.Share += member.Share;

        _db.RequestTeamMembers.Remove(member);
        req.Team.Remove(member);
        await _db.SaveChangesAsync();

        return Ok(MapRequest(req));
    }

    public record UpdateProgressDto(
        string Status,
        int Progress,
        List<string>? TechnologiesUsed,
        double? TimeAfterHrs,
        string? ProgressNotes
    );

    [HttpPut("{code}/progress")]
    public async Task<IActionResult> UpdateProgress(string code, [FromBody] UpdateProgressDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();

        var previousStatus = req.Status;
        req.Status = string.IsNullOrWhiteSpace(dto.Status) ? req.Status : dto.Status;
        req.Progress = dto.Status == "done" ? 100 : Math.Clamp(dto.Progress, 0, 100);
        req.ProgressNotes = dto.ProgressNotes;

        if (dto.TechnologiesUsed != null && dto.TechnologiesUsed.Count > 0)
        {
            req.TechnologiesUsed = string.Join(", ", dto.TechnologiesUsed);
            req.Category = dto.TechnologiesUsed[0];
        }

        if (dto.TimeAfterHrs.HasValue && dto.TimeAfterHrs.Value >= 0)
        {
            req.TimeAfterHrs = dto.TimeAfterHrs.Value;
            req.TimeAfterLabel = dto.TimeAfterHrs.Value < 1
                ? $"{Math.Round(dto.TimeAfterHrs.Value * 60)} min"
                : $"{dto.TimeAfterHrs.Value} hrs";

            var netSaving = Math.Max(0, req.TimeBeforeHrs - dto.TimeAfterHrs.Value);
            req.Hours = Math.Round(netSaving * GamificationService.GetFrequencyMultiplier(req.Frequency), 0);
        }

        // Award gamification points only on first transition to "done"
        if (previousStatus != "done" && req.Status == "done")
        {
            var basePoints = (int)Math.Round(req.Hours * 10);
            var complexityBonus = GamificationService.GetComplexityBonus(req.AiComp);
            var totalPoints = basePoints + complexityBonus;

            var isFlow = (req.TechnologiesUsed ?? req.Category).Contains("Flow", StringComparison.OrdinalIgnoreCase)
                         || (req.TechnologiesUsed ?? req.Category).Contains("Automate", StringComparison.OrdinalIgnoreCase);
            var appsAdd = isFlow ? 0 : 1;
            var flowsAdd = isFlow ? 1 : 0;

            if (req.Team.Any())
            {
                foreach (var member in req.Team)
                {
                    var sharePts = (int)Math.Round(totalPoints * member.Share / 100.0);
                    var shareHrs = Math.Round(req.Hours * member.Share / 100.0, 1);
                    await GamificationService.AwardPointsAsync(_db, member.Name, sharePts, shareHrs, appsAdd, flowsAdd);
                }
            }
            else if (!string.IsNullOrWhiteSpace(req.PickedBy))
            {
                await GamificationService.AwardPointsAsync(_db, req.PickedBy, totalPoints, req.Hours, appsAdd, flowsAdd);
            }

            // Requester deployment bonus (+50 pts)
            await GamificationService.AwardPointsAsync(_db, req.SubmittedBy, 50);

            // Sync linked Idea if one exists
            var linkedIdea = await _db.Ideas.FirstOrDefaultAsync(i => i.LinkedRequestCode == req.RequestCode);
            if (linkedIdea != null && !linkedIdea.Deployed)
            {
                linkedIdea.Deployed = true;
                linkedIdea.Pts += 50;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    private static object MapRequest(AutomationRequest r) => new
    {
        DbId = r.Id,
        Id = r.RequestCode,
        r.Title,
        r.Category,
        r.Priority,
        r.Status,
        r.Hours,
        Date = r.DateLabel,
        r.SubmittedBy,
        r.Desc,
        r.CurrentSteps,
        r.RequestType,
        r.ParentRequestCode,
        r.WhyNotEnough,
        r.Dept,
        r.Frequency,
        r.TimeBeforeHrs,
        TimeBefore = r.TimeBeforeLabel,
        r.TimeAfterHrs,
        TimeAfter = r.TimeAfterLabel,
        r.IdealSolution,
        r.Benefits,
        r.Attachments,
        r.AiTech,
        r.AiComp,
        r.AiTime,
        r.IsPotentialDuplicate,
        r.DuplicateOf,
        r.DupJustification,
        r.RedirectDetails,
        r.PickedBy,
        r.IsApproved,
        r.ApprovedAt,
        r.Progress,
        r.Deadline,
        r.ProgressNotes,
        TechnologiesUsed = string.IsNullOrWhiteSpace(r.TechnologiesUsed)
            ? Array.Empty<string>()
            : r.TechnologiesUsed.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries),
        Team = r.Team.Select(t => new { t.Name, t.Share })
    };
}
