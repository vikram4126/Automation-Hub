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
public class RequestsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public RequestsController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? submittedBy,
        [FromQuery] string? pickedBy,
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery] string? scope,
        [FromQuery] string? fy)
    {
        var currentFy = GamificationService.GetCurrentFinancialYear();
        var query = _db.Requests
            .Include(r => r.Team)
            .Include(r => r.AttachmentsList)
            .AsQueryable();

        if (!string.Equals(fy, "all", StringComparison.OrdinalIgnoreCase))
        {
            var targetFy = string.IsNullOrWhiteSpace(fy) ? currentFy : fy.Trim();
            query = query.Where(r => r.FinancialYear == targetFy);
        }

        if (!string.IsNullOrWhiteSpace(submittedBy))
        {
            var lower = submittedBy.ToLower();
            query = query.Where(r =>
                r.SubmittedBy.ToLower() == lower ||
                (r.SubmittedByEmail != null && r.SubmittedByEmail.ToLower() == lower));
        }

        if (!string.IsNullOrWhiteSpace(pickedBy))
        {
            var normalized = pickedBy.Split('(')[0].Trim().ToLower();
            query = query.Where(r =>
                (r.PickedBy != null && r.PickedBy.ToLower().Contains(normalized)) ||
                r.Team.Any(t => t.Name.ToLower().Contains(normalized)));
        }

        if (scope == "my-team")
        {
            var currentName = User.FindFirstValue(ClaimTypes.Name) ?? string.Empty;
            var currentEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
            var currentRole = User.FindFirstValue(ClaimTypes.Role) ?? "Employee";
            var isSes = IsCentralApprover();

            if (!isSes && currentRole != "System Admin")
            {
                // Leaders see requests submitted by or worked on by anyone in their Org Chart reporting subtree
                var allUsers = await _db.UserStats.ToListAsync();
                var rootUser = allUsers.FirstOrDefault(u =>
                    u.Name.Equals(currentName, StringComparison.OrdinalIgnoreCase) ||
                    (!string.IsNullOrEmpty(currentEmail) && string.Equals(u.Email, currentEmail, StringComparison.OrdinalIgnoreCase)));

                var reportNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                if (rootUser != null)
                {
                    var visited = new HashSet<int> { rootUser.Id };
                    var queue = new Queue<UserStat>();
                    queue.Enqueue(rootUser);
                    while (queue.Count > 0)
                    {
                        var mgr = queue.Dequeue();
                        var children = allUsers.Where(u =>
                            !visited.Contains(u.Id) &&
                            ((!string.IsNullOrWhiteSpace(u.ManagerEmail) && !string.IsNullOrWhiteSpace(mgr.Email) && u.ManagerEmail.Equals(mgr.Email, StringComparison.OrdinalIgnoreCase)) ||
                             (!string.IsNullOrWhiteSpace(u.ManagerName) && u.ManagerName.Equals(mgr.Name, StringComparison.OrdinalIgnoreCase))))
                            .ToList();
                        foreach (var child in children)
                        {
                            visited.Add(child.Id);
                            reportNames.Add(child.Name.ToLowerInvariant());
                            queue.Enqueue(child);
                        }
                    }
                }

                query = query.Where(r =>
                    reportNames.Contains(r.SubmittedBy.ToLower()) ||
                    (r.PickedBy != null && reportNames.Contains(r.PickedBy.ToLower())) ||
                    (r.ManagerName != null && r.ManagerName.ToLower() == currentName.ToLower()) ||
                    (r.ManagerEmail != null && !string.IsNullOrEmpty(currentEmail) && r.ManagerEmail.ToLower() == currentEmail.ToLower()));
            }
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
        string? AutoAssignTo
    );

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Desc))
            return BadRequest(new { message = "Description is required." });

        var currentUser = await GetCurrentUserAsync();
        var submitterName = currentUser?.Name ?? User.FindFirstValue(ClaimTypes.Name) ?? "Employee";
        var submitterEmail = currentUser?.Email ?? User.FindFirstValue(ClaimTypes.Email);
        var submitterRole = currentUser?.Role ?? "Employee";

        var currentFy = GamificationService.GetCurrentFinancialYear();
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

        var freq = string.IsNullOrWhiteSpace(dto.Frequency) ? "Monthly" : dto.Frequency;
        var annualHours = Math.Round(dto.TimeBeforeHrs * GamificationService.GetFrequencyMultiplier(freq), 0);

        var derivedTitle = !string.IsNullOrWhiteSpace(dto.Title)
            ? dto.Title.Trim()
            : dto.Desc.Trim().Length > 48
                ? dto.Desc.Trim()[..45] + "..."
                : dto.Desc.Trim();

        var centralApprover = await _db.UserStats.FirstOrDefaultAsync(u =>
            (u.Username != null && u.Username.ToLower() == "sespriye") ||
            u.Name.ToLower() == "ses priye");
        var approverName = centralApprover?.Name ?? "Ses Priye";
        var approverEmail = centralApprover?.Email ?? "sespriye@kpmg.com";

        var isEnhancement = dto.RequestType == "enhancement" || dto.RequestType == "Enhancement Request";
        var targetDev = isEnhancement && !string.IsNullOrWhiteSpace(dto.AutoAssignTo) ? dto.AutoAssignTo.Trim() : null;
        var autoApprove = submitterName.Equals(approverName, StringComparison.OrdinalIgnoreCase);

        var req = new AutomationRequest
        {
            RequestCode = code,
            Title = derivedTitle,
            Desc = dto.Desc.Trim(),
            CurrentSteps = dto.CurrentSteps,
            RequestType = isEnhancement ? "Enhancement Request" : "New Request",
            ParentRequestCode = dto.ParentRequestCode,
            WhyNotEnough = dto.WhyNotEnough,
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "Pending Tech" : dto.Category,
            Priority = string.IsNullOrWhiteSpace(dto.Priority) ? "Medium" : dto.Priority,
            Status = "open",
            Hours = annualHours,
            DateLabel = DateTime.Now.ToString("MMM dd"),
            SubmittedBy = submitterName,
            SubmittedByEmail = submitterEmail,
            ManagerName = approverName,
            ManagerEmail = approverEmail,
            Dept = string.IsNullOrWhiteSpace(dto.Dept) ? (currentUser?.Department ?? "Operations") : dto.Dept,
            Frequency = freq,
            TimeBeforeHrs = dto.TimeBeforeHrs,
            TimeBeforeLabel = $"{dto.TimeBeforeHrs} hrs",
            TimeAfterLabel = "TBD",
            IdealSolution = dto.IdealSolution,
            Benefits = dto.Benefits,
            Attachments = dto.Attachments,
            AiTech = string.IsNullOrWhiteSpace(dto.AiTech) ? "TBD (Dev to select)" : dto.AiTech,
            AiComp = string.IsNullOrWhiteSpace(dto.AiComp) ? "Medium" : dto.AiComp,
            AiTime = string.IsNullOrWhiteSpace(dto.AiTime) ? "2-3 Weeks" : dto.AiTime,
            IsPotentialDuplicate = dto.IsPotentialDuplicate && !isEnhancement,
            DuplicateOf = dto.DuplicateOf,
            PickedBy = null,
            TargetDeveloper = targetDev,
            Progress = 0,
            IsApproved = autoApprove,
            ApprovedBy = autoApprove ? submitterName : null,
            ApprovedAt = autoApprove ? DateTime.Now.ToString("dd MMM yyyy, hh:mm tt") : null,
            FinancialYear = currentFy,
            SubmittedAt = DateTime.UtcNow
        };

        if (autoApprove && isEnhancement)
        {
            await GamificationService.AwardPointsAsync(
                _db,
                submitterName,
                25,
                category: "Enhancement Approved",
                referenceCode: req.RequestCode,
                title: req.Title,
                reason: $"Enhancement request {req.RequestCode} approved (+25 pts)",
                awardedBy: submitterName,
                financialYear: currentFy);
        }

        _db.Requests.Add(req);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { id = req.Id }, MapRequest(req));
    }

    public record PickRequestDto(string? DeveloperName, string? DupJustification);

    [HttpPost("{code}/pick")]
    public async Task<IActionResult> Pick(string code, [FromBody] PickRequestDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        if (req.Status != "open")
            return BadRequest(new { message = "Only open requests can be picked." });

        if (!req.IsApproved)
            return StatusCode(403, new { message = "Only requests approved by Ses Priye can be picked." });

        var currentName = User.FindFirstValue(ClaimTypes.Name);
        var dev = !string.IsNullOrWhiteSpace(currentName)
            ? currentName
            : (string.IsNullOrWhiteSpace(dto.DeveloperName) ? "Developer" : dto.DeveloperName.Trim());

        req.PickedBy = dev;
        req.Status = "picked";
        req.DupJustification = dto.DupJustification;
        req.Progress = Math.Max(req.Progress, 10);
        req.LastUpdatedAt = DateTime.UtcNow;
        req.LastUpdatedBy = dev;
        req.LastActivitySummary = $"Picked task ({req.Progress}%)";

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
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        if (!IsCentralApprover())
            return StatusCode(403, new { message = "Only Ses Priye can approve requests." });

        if (req.Status != "open")
            return BadRequest(new { message = "Only open requests can be approved." });

        var wasApproved = req.IsApproved;
        var currentName = User.FindFirstValue(ClaimTypes.Name) ?? "Ses Priye";
        req.IsApproved = true;
        req.ApprovedBy = currentName;
        req.ApprovedAt = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");

        // Award +25 pts to Enhancement Request submitter once approved (stays open for all developers to pick)
        if (!wasApproved && req.RequestType == "Enhancement Request")
        {
            await GamificationService.AwardPointsAsync(
                _db,
                req.SubmittedBy,
                25,
                category: "Enhancement Approved",
                referenceCode: req.RequestCode,
                title: req.Title,
                reason: $"Enhancement request {req.RequestCode} approved by {currentName} (+25 pts)",
                awardedBy: currentName,
                financialYear: req.FinancialYear);
        }

        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    public record RejectDto(string? Reason);

    [HttpPost("{code}/reject")]
    public async Task<IActionResult> Reject(string code, [FromBody] RejectDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        if (!IsCentralApprover())
            return StatusCode(403, new { message = "Only Ses Priye can reject requests." });

        if (string.IsNullOrWhiteSpace(dto.Reason) || dto.Reason.Trim().Length < 3)
            return BadRequest(new { message = "Please enter a rejection reason (at least 3 characters)." });

        var reason = dto.Reason.Trim();
        req.IsApproved = false;
        req.Status = "rejected";
        req.RejectionReason = reason;
        req.LastUpdatedAt = DateTime.UtcNow;
        req.LastUpdatedBy = User.FindFirstValue(ClaimTypes.Name) ?? "Ses Priye";
        req.LastActivitySummary = $"Rejected — {reason}";
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    private bool IsCentralApprover()
    {
        var currentName = User.FindFirstValue(ClaimTypes.Name) ?? string.Empty;
        var currentEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;

        return currentName.Equals("Ses Priye", StringComparison.OrdinalIgnoreCase)
            || currentEmail.Equals("sespriye@kpmg.com", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsArchivedRequest(AutomationRequest req) =>
        !string.IsNullOrWhiteSpace(req.FinancialYear) &&
        !req.FinancialYear.Equals(GamificationService.GetCurrentFinancialYear(), StringComparison.OrdinalIgnoreCase);

    public record RedirectDto(string? RedirectDetails);

    [HttpPost("{code}/redirect")]
    public async Task<IActionResult> RedirectExisting(string code, [FromBody] RedirectDto dto)
    {
        if (!IsCentralApprover())
            return StatusCode(403, new { message = "Only Ses Priye can redirect or close requests." });

        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        req.Status = "duplicate";
        req.RedirectDetails = dto.RedirectDetails;
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    [HttpPost("{code}/close-duplicate")]
    public async Task<IActionResult> CloseDuplicate(string code)
    {
        if (!IsCentralApprover())
            return StatusCode(403, new { message = "Only Ses Priye can close requests as duplicate." });

        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        req.Status = "duplicate";
        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    public record AddTeammateDto(string Name, int Share);

    [HttpPost("{code}/team")]
    public async Task<IActionResult> AddTeammate(string code, [FromBody] AddTeammateDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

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

        req.LastUpdatedAt = DateTime.UtcNow;
        req.LastUpdatedBy = User.FindFirstValue(ClaimTypes.Name) ?? req.PickedBy ?? "Developer";
        req.LastActivitySummary = $"Added teammate {dto.Name.Trim()} ({dto.Share}% share)";

        await _db.SaveChangesAsync();
        return Ok(MapRequest(req));
    }

    [HttpDelete("{code}/team/{memberName}")]
    public async Task<IActionResult> RemoveTeammate(string code, string memberName)
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        var decoded = Uri.UnescapeDataString(memberName);
        if (decoded == req.PickedBy)
            return BadRequest(new { message = "Cannot remove primary lead." });

        var member = req.Team.FirstOrDefault(m => m.Name == decoded);
        if (member == null) return NotFound();

        var lead = req.Team.FirstOrDefault(m => m.Name == req.PickedBy);
        if (lead != null) lead.Share += member.Share;

        _db.RequestTeamMembers.Remove(member);
        req.Team.Remove(member);
        req.LastUpdatedAt = DateTime.UtcNow;
        req.LastUpdatedBy = User.FindFirstValue(ClaimTypes.Name) ?? req.PickedBy ?? "Developer";
        req.LastActivitySummary = $"Removed teammate {decoded}";
        await _db.SaveChangesAsync();

        return Ok(MapRequest(req));
    }

    public record UpdateProgressDto(
        string Status,
        int Progress,
        List<string>? TechnologiesUsed,
        double? TimeAfterHrs,
        string? ProgressNotes,
        string? ProjectUrl
    );

    [HttpPut("{code}/progress")]
    public async Task<IActionResult> UpdateProgress(string code, [FromBody] UpdateProgressDto dto)
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });

        var previousStatus = req.Status;
        req.Status = string.IsNullOrWhiteSpace(dto.Status) ? req.Status : dto.Status;
        req.Progress = dto.Status == "done" ? 100 : Math.Clamp(dto.Progress, 0, 100);
        req.ProgressNotes = dto.ProgressNotes;

        if (dto.ProjectUrl != null)
        {
            var trimmedUrl = dto.ProjectUrl.Trim();
            if (string.IsNullOrEmpty(trimmedUrl))
            {
                req.ProjectUrl = null;
            }
            else
            {
                req.ProjectUrl = trimmedUrl.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
                    || trimmedUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                    ? trimmedUrl
                    : $"https://{trimmedUrl}";
            }
        }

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

        var updaterName = User.FindFirstValue(ClaimTypes.Name) ?? req.PickedBy ?? "Developer";
        var statusLabel = req.Status switch
        {
            "done" => "Completed",
            "test" => "Testing / UAT",
            "dev" => "In Development",
            "picked" => "Picked / Planning",
            _ => req.Status
        };
        var noteSnippet = string.IsNullOrWhiteSpace(req.ProgressNotes)
            ? string.Empty
            : $" — {req.ProgressNotes.Trim()}";
        req.LastUpdatedAt = DateTime.UtcNow;
        req.LastUpdatedBy = updaterName;
        req.LastActivitySummary = $"Updated to {statusLabel} ({req.Progress}%){noteSnippet}";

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
                    await GamificationService.AwardPointsAsync(
                        _db,
                        member.Name,
                        sharePts,
                        shareHrs,
                        appsAdd,
                        flowsAdd,
                        category: "Completed Build",
                        referenceCode: req.RequestCode,
                        title: req.Title,
                        reason: $"Completed {req.RequestCode} ({member.Share}% team share · {req.AiComp} complexity)",
                        awardedBy: updaterName,
                        financialYear: req.FinancialYear);
                }
            }
            else if (!string.IsNullOrWhiteSpace(req.PickedBy))
            {
                await GamificationService.AwardPointsAsync(
                    _db,
                    req.PickedBy,
                    totalPoints,
                    req.Hours,
                    appsAdd,
                    flowsAdd,
                    category: "Completed Build",
                    referenceCode: req.RequestCode,
                    title: req.Title,
                    reason: $"Completed {req.RequestCode} (100% build · {req.AiComp} complexity)",
                    awardedBy: updaterName,
                    financialYear: req.FinancialYear);
            }

            await GamificationService.AwardPointsAsync(
                _db,
                req.SubmittedBy,
                50,
                category: "Deployment Bonus",
                referenceCode: req.RequestCode,
                title: req.Title,
                reason: $"Submitted automation {req.RequestCode} deployed (+50 bonus pts)",
                awardedBy: updaterName,
                financialYear: req.FinancialYear);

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

    [HttpPost("{code}/attachments")]
    [RequestSizeLimit(25 * 1024 * 1024)]
    public async Task<IActionResult> UploadAttachments(string code, [FromForm] List<IFormFile> files, [FromQuery] string kind = "request")
    {
        var req = await _db.Requests.Include(r => r.Team).Include(r => r.AttachmentsList).FirstOrDefaultAsync(r => r.RequestCode == code);
        if (req == null) return NotFound();
        if (IsArchivedRequest(req))
            return BadRequest(new { message = $"Requests in {req.FinancialYear} are archived and read-only." });
        if (files == null || files.Count == 0)
            return BadRequest(new { message = "No files uploaded." });

        var uploadsDir = Path.Combine(_env.ContentRootPath, "uploads");
        Directory.CreateDirectory(uploadsDir);

        var uploader = User.FindFirstValue(ClaimTypes.Name) ?? "User";

        foreach (var file in files)
        {
            if (file.Length <= 0) continue;
            var safeName = Path.GetFileName(file.FileName);
            var storedName = $"{code}_{Guid.NewGuid():N}_{safeName}";
            var fullPath = Path.Combine(uploadsDir, storedName);

            await using (var stream = new FileStream(fullPath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            req.AttachmentsList.Add(new RequestAttachment
            {
                AutomationRequestId = req.Id,
                RequestCode = req.RequestCode,
                FileName = safeName,
                StoredFileName = storedName,
                ContentType = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType,
                SizeBytes = file.Length,
                AttachmentKind = kind == "solution" ? "solution" : "request",
                UploadedBy = uploader,
                UploadedAt = DateTime.UtcNow
            });
        }

        req.Attachments = req.AttachmentsList.Count;
        await _db.SaveChangesAsync();

        return Ok(MapRequest(req));
    }

    [HttpGet("attachments/{attachmentId:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> DownloadAttachment(int attachmentId)
    {
        var attachment = await _db.RequestAttachments.FindAsync(attachmentId);
        if (attachment == null) return NotFound();

        var fullPath = Path.Combine(_env.ContentRootPath, "uploads", attachment.StoredFileName);
        if (!System.IO.File.Exists(fullPath)) return NotFound(new { message = "File not found on disk." });

        var bytes = await System.IO.File.ReadAllBytesAsync(fullPath);
        return File(bytes, attachment.ContentType, attachment.FileName);
    }

    private async Task<UserStat?> GetCurrentUserAsync()
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(idClaim, out var userId)) return null;
        return await _db.UserStats.FindAsync(userId);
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
        r.SubmittedByEmail,
        r.ManagerName,
        r.ManagerEmail,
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
        Attachments = r.AttachmentsList.Count > 0 ? r.AttachmentsList.Count : r.Attachments,
        AttachmentsList = r.AttachmentsList.Select(a => new
        {
            a.Id,
            a.FileName,
            a.SizeBytes,
            a.AttachmentKind,
            a.UploadedBy,
            a.UploadedAt,
            DownloadUrl = $"/api/requests/attachments/{a.Id}"
        }),
        r.AiTech,
        r.AiComp,
        r.AiTime,
        r.IsPotentialDuplicate,
        r.DuplicateOf,
        r.DupJustification,
        r.RedirectDetails,
        r.PickedBy,
        r.TargetDeveloper,
        r.IsApproved,
        r.ApprovedBy,
        r.ApprovedAt,
        r.FinancialYear,
        r.RejectionReason,
        r.Progress,
        r.Deadline,
        r.ProgressNotes,
        r.ProjectUrl,
        r.SubmittedAt,
        r.LastUpdatedAt,
        r.LastUpdatedBy,
        r.LastActivitySummary,
        TechnologiesUsed = string.IsNullOrWhiteSpace(r.TechnologiesUsed)
            ? Array.Empty<string>()
            : r.TechnologiesUsed.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries),
        Team = r.Team.Select(t => new { t.Name, t.Share })
    };
}
