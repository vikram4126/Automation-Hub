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
public class AnalyticsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AnalyticsController(AppDbContext db) => _db = db;

    private record FyLeaderRow(
        int Rank,
        int Id,
        string Name,
        string Role,
        string Department,
        int Points,
        int Apps,
        int Flows,
        double HrsSaved,
        string Title);

    private async Task<(List<string> AvailableFys, string CurrentFy, string TargetFy, bool IsArchived)> ResolveFinancialYearAsync(string? fy)
    {
        var currentFy = GamificationService.GetCurrentFinancialYear();
        var reqFys = await _db.Requests.Select(r => r.FinancialYear).Distinct().ToListAsync();
        var ideaFys = await _db.Ideas.Select(i => i.FinancialYear).Distinct().ToListAsync();
        var txFys = await _db.PointTransactions.Select(p => p.FinancialYear).Distinct().ToListAsync();

        var available = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { currentFy };
        foreach (var item in reqFys.Concat(ideaFys).Concat(txFys))
        {
            if (!string.IsNullOrWhiteSpace(item)) available.Add(item.Trim());
        }

        var ordered = available
            .OrderByDescending(GamificationService.ParseFyStartYear)
            .ThenByDescending(x => x)
            .ToList();

        var targetFy = string.IsNullOrWhiteSpace(fy) ? currentFy : fy.Trim();
        var isArchived = !targetFy.Equals(currentFy, StringComparison.OrdinalIgnoreCase);
        return (ordered, currentFy, targetFy, isArchived);
    }

    private async Task<List<FyLeaderRow>> BuildFyUserStatsAsync(string targetFy)
    {
        var users = await _db.UserStats.ToListAsync();
        var txs = await _db.PointTransactions.Where(p => p.FinancialYear == targetFy).ToListAsync();
        var doneReqs = await _db.Requests.Include(r => r.Team)
            .Where(r => r.FinancialYear == targetFy && r.Status == "done")
            .ToListAsync();

        var pointsByName = txs
            .GroupBy(t => t.UserName, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.Points), StringComparer.OrdinalIgnoreCase);

        var hrsByName = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase);
        var appsByName = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var flowsByName = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

        foreach (var req in doneReqs)
        {
            var techStr = req.TechnologiesUsed ?? req.Category;
            var isFlow = techStr.Contains("Flow", StringComparison.OrdinalIgnoreCase)
                         || techStr.Contains("Automate", StringComparison.OrdinalIgnoreCase);

            void AddStat(string name, int sharePct)
            {
                if (string.IsNullOrWhiteSpace(name)) return;
                var normalized = name.Split('(')[0].Trim();
                var shareHrs = Math.Round(req.Hours * sharePct / 100.0, 1);
                hrsByName[normalized] = Math.Round(hrsByName.GetValueOrDefault(normalized) + shareHrs, 1);
                if (isFlow) flowsByName[normalized] = flowsByName.GetValueOrDefault(normalized) + 1;
                else appsByName[normalized] = appsByName.GetValueOrDefault(normalized) + 1;
            }

            if (req.Team.Any())
            {
                foreach (var member in req.Team) AddStat(member.Name, member.Share);
            }
            else if (!string.IsNullOrWhiteSpace(req.PickedBy))
            {
                AddStat(req.PickedBy, 100);
            }
        }

        return users.Select(u =>
        {
            var pts = pointsByName.GetValueOrDefault(u.Name);
            var hrs = hrsByName.GetValueOrDefault(u.Name);
            var apps = appsByName.GetValueOrDefault(u.Name);
            var flows = flowsByName.GetValueOrDefault(u.Name);
            return new FyLeaderRow(
                0,
                u.Id,
                u.Name,
                u.Role,
                u.Department,
                pts,
                apps,
                flows,
                hrs,
                GamificationService.ComputeBadge(pts));
        }).ToList();
    }

    [HttpGet("financial-years")]
    public async Task<IActionResult> GetFinancialYears()
    {
        var (available, currentFy, _, _) = await ResolveFinancialYearAsync(null);
        return Ok(new { currentFy, availableFys = available });
    }

    [HttpGet("leaderboard")]
    public async Task<IActionResult> GetLeaderboard([FromQuery] string? fy)
    {
        var (_, _, targetFy, _) = await ResolveFinancialYearAsync(fy);
        var stats = await BuildFyUserStatsAsync(targetFy);

        var ranked = stats
            .Where(u => u.Points > 0)
            .OrderByDescending(u => u.Points)
            .ThenByDescending(u => u.HrsSaved)
            .ThenBy(u => u.Name)
            .Select((u, index) => u with { Rank = index + 1 })
            .ToList();

        return Ok(ranked);
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.UserStats.OrderBy(u => u.Name).ToListAsync();
        return Ok(users.Select(AuthController.MapUser));
    }

    public record CreateUserDto(string Name, string? Email, string? Username, string? Department, string? ManagerName, string? Role);

    [HttpPost("users")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Name is required." });

        var name = dto.Name.Trim();
        if (await _db.UserStats.AnyAsync(u => u.Name.ToLower() == name.ToLower()))
            return Conflict(new { message = "User already exists." });

        var managerName = string.IsNullOrWhiteSpace(dto.ManagerName) ? null : dto.ManagerName.Trim();
        string? managerEmail = null;
        if (managerName != null)
        {
            var mgr = await _db.UserStats.FirstOrDefaultAsync(m => m.Name.ToLower() == managerName.ToLower());
            managerEmail = mgr?.Email;
        }

        var user = new UserStat
        {
            Name = name,
            Email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim().ToLowerInvariant(),
            Username = string.IsNullOrWhiteSpace(dto.Username) ? null : dto.Username.Trim().ToLowerInvariant(),
            Department = string.IsNullOrWhiteSpace(dto.Department) ? "Operations" : dto.Department.Trim(),
            ManagerName = managerName,
            ManagerEmail = managerEmail,
            Role = string.IsNullOrWhiteSpace(dto.Role) ? "Employee" : dto.Role.Trim(),
            Points = 0,
            Title = "Innovator",
            MustChangePassword = true,
            LastUpdated = DateTime.UtcNow
        };
        user.PasswordHash = AuthService.HashPassword(user, AuthService.DefaultPassword);

        _db.UserStats.Add(user);
        await _db.SaveChangesAsync();
        return Ok(AuthController.MapUser(user));
    }

    public record UpdateUserRoleDto(string? Role, string? ManagerName, string? Department, string? Designation);

    [HttpPut("users/{id:int}")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserRoleDto dto)
    {
        var user = await _db.UserStats.FindAsync(id);
        if (user == null) return NotFound();

        if (!string.IsNullOrWhiteSpace(dto.Role))
            user.Role = dto.Role.Trim();

        if (dto.ManagerName != null)
        {
            var cleanMgr = dto.ManagerName.Trim();
            if (string.IsNullOrEmpty(cleanMgr))
            {
                user.ManagerName = null;
                user.ManagerEmail = null;
            }
            else if (!cleanMgr.Equals(user.Name, StringComparison.OrdinalIgnoreCase))
            {
                var mgr = await _db.UserStats.FirstOrDefaultAsync(m => m.Name.ToLower() == cleanMgr.ToLower());
                user.ManagerName = mgr?.Name ?? cleanMgr;
                user.ManagerEmail = mgr?.Email;
            }
        }

        if (!string.IsNullOrWhiteSpace(dto.Department))
            user.Department = dto.Department.Trim();

        if (dto.Designation != null)
            user.Designation = string.IsNullOrWhiteSpace(dto.Designation) ? null : dto.Designation.Trim();

        user.LastUpdated = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(AuthController.MapUser(user));
    }

    [HttpDelete("users/{id:int}")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var currentIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(currentIdClaim, out var currentId) && currentId == id)
            return BadRequest(new { message = "You cannot delete your own signed-in account." });

        var user = await _db.UserStats.FindAsync(id);
        if (user == null) return NotFound();

        var fallbackManagerName = user.ManagerName;
        var fallbackManagerEmail = user.ManagerEmail;

        // Reassign any direct reports so no one becomes orphaned in the Org Chart
        var directReports = await _db.UserStats
            .Where(u => u.Id != id && u.ManagerName != null && u.ManagerName.ToLower() == user.Name.ToLower())
            .ToListAsync();

        foreach (var child in directReports)
        {
            child.ManagerName = fallbackManagerName;
            child.ManagerEmail = fallbackManagerEmail;
            child.LastUpdated = DateTime.UtcNow;
        }

        // Reassign pending requests managed by this user to their skip-level manager
        var managedRequests = await _db.Requests
            .Where(r => r.ManagerName != null && r.ManagerName.ToLower() == user.Name.ToLower())
            .ToListAsync();

        foreach (var req in managedRequests)
        {
            req.ManagerName = fallbackManagerName;
            req.ManagerEmail = fallbackManagerEmail;
        }

        _db.UserStats.Remove(user);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            deletedId = id,
            deletedName = user.Name,
            reassignedCount = directReports.Count,
            reassignedManager = fallbackManagerName
        });
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard([FromQuery] string? fy)
    {
        var userName = User.FindFirstValue(ClaimTypes.Name) ?? "User";
        var userEmail = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;
        var userRole = User.FindFirstValue(ClaimTypes.Role) ?? "Employee";

        var (availableFys, currentFy, targetFy, isArchived) = await ResolveFinancialYearAsync(fy);

        var requests = await _db.Requests
            .Include(r => r.Team)
            .Where(r => r.FinancialYear == targetFy)
            .ToListAsync();
        var ideas = await _db.Ideas
            .Where(i => i.FinancialYear == targetFy)
            .ToListAsync();

        var fyUserStats = await BuildFyUserStatsAsync(targetFy);
        var currentUserFy = fyUserStats.FirstOrDefault(u => u.Name.Equals(userName, StringComparison.OrdinalIgnoreCase));

        var totalHoursSaved = Math.Round(requests.Where(r => r.Status != "duplicate" && r.Status != "rejected").Sum(r => r.Hours));
        var activeProjects = requests.Count(r => r.Status != "duplicate" && r.Status != "rejected");
        var deptCount = requests.Select(r => r.Dept).Distinct().Count();

        var deptData = requests
            .Where(r => r.Status != "duplicate" && r.Status != "rejected")
            .GroupBy(r => r.Dept)
            .Select(g => new { Name = g.Key, Value = Math.Round(g.Sum(x => x.Hours)) })
            .OrderByDescending(x => x.Value)
            .Take(6)
            .ToList();

        var recentActivity = requests
            .OrderByDescending(r => r.LastUpdatedAt ?? r.SubmittedAt)
            .ThenByDescending(r => r.Id)
            .Take(4)
            .Select(r => new
            {
                r.Id,
                r.Title,
                Status = r.Status == "done" ? "Completed" : (r.Status == "open" ? "Submitted" : "In Progress"),
                Time = r.LastUpdatedAt.HasValue ? r.LastUpdatedAt.Value.ToLocalTime().ToString("dd MMM, hh:mm tt") : r.DateLabel,
                User = r.LastUpdatedBy ?? r.PickedBy ?? r.SubmittedBy
            });

        var myOpenRequests = requests.Count(r =>
            r.SubmittedBy.Equals(userName, StringComparison.OrdinalIgnoreCase) && r.Status != "done" && r.Status != "duplicate" && r.Status != "rejected");
        var myInDev = requests.Count(r =>
            r.SubmittedBy.Equals(userName, StringComparison.OrdinalIgnoreCase) && (r.Status == "dev" || r.Status == "test"));
        var myIdeasCount = ideas.Count(i => i.Author.Equals(userName, StringComparison.OrdinalIgnoreCase));
        var myApprovedIdeas = ideas.Count(i => i.Author.Equals(userName, StringComparison.OrdinalIgnoreCase) && i.Approved);

        var isSes = userName.Equals("Ses Priye", StringComparison.OrdinalIgnoreCase)
            || userEmail.Equals("sespriye@kpmg.com", StringComparison.OrdinalIgnoreCase);

        var teamRequests = isSes
            ? requests
            : userRole == "System Admin"
                ? requests
                : requests.Where(r =>
                    (!string.IsNullOrEmpty(r.ManagerName) && r.ManagerName.Equals(userName, StringComparison.OrdinalIgnoreCase)) ||
                    (!string.IsNullOrEmpty(r.ManagerEmail) && !string.IsNullOrEmpty(userEmail) && r.ManagerEmail.Equals(userEmail, StringComparison.OrdinalIgnoreCase)))
                    .ToList();

        var pendingTeamApprovals = isSes
            ? requests.Count(r => !r.IsApproved && r.Status == "open")
            : 0;
        var pendingIdeaApprovals = isSes
            ? ideas.Count(i => !i.Approved && !i.Rejected)
            : 0;

        var activeReqs = requests.Where(r => r.Status != "duplicate" && r.Status != "rejected").ToList();
        var fyMonths = new[] { "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep" };
        var executiveData = fyMonths.Select(m =>
        {
            var monthReqs = activeReqs.Where(r =>
                r.SubmittedAt.ToLocalTime().ToString("MMM", System.Globalization.CultureInfo.InvariantCulture)
                    .Equals(m, StringComparison.OrdinalIgnoreCase))
                .ToList();
            return new
            {
                name = m,
                requests = monthReqs.Count,
                completed = monthReqs.Count(r => r.Status == "done"),
                roi = (int)Math.Round(monthReqs.Sum(r => r.Hours))
            };
        }).ToArray();

        return Ok(new
        {
            CurrentFy = currentFy,
            SelectedFy = targetFy,
            IsArchivedFy = isArchived,
            AvailableFys = availableFys,
            TotalHoursSaved = totalHoursSaved,
            EstFinancialValue = Math.Round(totalHoursSaved * 38 / 1000.0),
            ActiveProjects = activeProjects,
            DeptCount = deptCount,
            DeptData = deptData,
            ExecutiveData = executiveData,
            RecentActivity = recentActivity,
            TeamStats = new
            {
                TeamRequestsCount = teamRequests.Count,
                PendingRequestApprovals = pendingTeamApprovals,
                PendingIdeaApprovals = pendingIdeaApprovals,
                TeamHoursSaved = Math.Round(teamRequests.Where(r => r.Status != "duplicate" && r.Status != "rejected").Sum(r => r.Hours))
            },
            MyStats = new
            {
                OpenRequests = myOpenRequests,
                InDevelopment = myInDev,
                IdeasSubmitted = myIdeasCount,
                ApprovedIdeas = myApprovedIdeas,
                HoursSaved = currentUserFy?.HrsSaved ?? 0,
                Points = currentUserFy?.Points ?? 0,
                Badge = currentUserFy?.Title ?? GamificationService.ComputeBadge(currentUserFy?.Points ?? 0)
            }
        });
    }

    [HttpGet("reports")]
    [Authorize(Roles = "Leadership,System Admin")]
    public async Task<IActionResult> GetReports([FromQuery] string? fy)
    {
        var (availableFys, currentFy, targetFy, isArchived) = await ResolveFinancialYearAsync(fy);
        var requests = await _db.Requests
            .Include(r => r.Team)
            .Where(r => r.FinancialYear == targetFy && r.Status != "duplicate" && r.Status != "rejected")
            .ToListAsync();
        var total = Math.Max(1, requests.Count);

        var deptBreakdown = requests
            .GroupBy(r => r.Dept)
            .Select(g => new { Name = g.Key, Value = (int)Math.Round(g.Count() * 100.0 / total) })
            .OrderByDescending(x => x.Value)
            .ToList();

        var techBreakdown = requests
            .GroupBy(r => r.Category)
            .Select(g => new { Name = g.Key, Percent = (int)Math.Round(g.Count() * 100.0 / total) })
            .OrderByDescending(x => x.Percent)
            .Take(4)
            .ToList();

        var tableData = requests
            .Where(r => r.Status == "done" || r.Status == "test" || r.Status == "dev")
            .OrderByDescending(r => r.Hours)
            .Select(r => new
            {
                Project = r.Title,
                Dept = r.Dept,
                Dev = r.PickedBy ?? "Unassigned",
                Tech = string.IsNullOrWhiteSpace(r.TechnologiesUsed) ? r.Category : r.TechnologiesUsed,
                Hours = r.Hours,
                Status = r.Status
            })
            .ToList();

        var fyMonths = new[] { "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep" };
        var monthlyData = fyMonths.Select(m =>
        {
            var monthReqs = requests.Where(r =>
                r.SubmittedAt.ToLocalTime().ToString("MMM", System.Globalization.CultureInfo.InvariantCulture)
                    .Equals(m, StringComparison.OrdinalIgnoreCase))
                .ToList();
            return new
            {
                name = m,
                requests = monthReqs.Count,
                timeSaved = (int)Math.Round(monthReqs.Sum(r => r.Hours))
            };
        }).ToArray();

        return Ok(new
        {
            CurrentFy = currentFy,
            SelectedFy = targetFy,
            IsArchivedFy = isArchived,
            AvailableFys = availableFys,
            DeptBreakdown = deptBreakdown,
            TechBreakdown = techBreakdown,
            MonthlyData = monthlyData,
            TableData = tableData
        });
    }

    public record PointLedgerRow(
        string Id,
        string Category,
        string ReferenceCode,
        string Title,
        string Reason,
        int Points,
        string DateLabel,
        string? AwardedBy,
        bool IsVerifiedLedger);

    [HttpGet("my-points")]
    public async Task<IActionResult> GetMyPoints([FromQuery] string? fy)
    {
        var userName = User.FindFirstValue(ClaimTypes.Name) ?? "User";
        var (_, _, targetFy, _) = await ResolveFinancialYearAsync(fy);
        var fyStats = await BuildFyUserStatsAsync(targetFy);
        var rankedUsers = fyStats
            .Where(u => u.Points > 0)
            .OrderByDescending(u => u.Points)
            .ThenByDescending(u => u.HrsSaved)
            .ThenBy(u => u.Name)
            .ToList();
        var currentUser = fyStats.FirstOrDefault(u => u.Name.Equals(userName, StringComparison.OrdinalIgnoreCase));
        var rank = currentUser != null && currentUser.Points > 0
            ? rankedUsers.FindIndex(u => u.Id == currentUser.Id) + 1
            : 0;
        var totalPoints = currentUser?.Points ?? 0;

        var transactions = await _db.PointTransactions
            .Where(p => p.FinancialYear == targetFy && p.UserName.ToLower() == userName.ToLower())
            .OrderByDescending(p => p.Id)
            .ToListAsync();

        var ledger = transactions.Select(tx => new PointLedgerRow(
            $"TX-{tx.Id}",
            tx.Category,
            tx.ReferenceCode,
            tx.Title,
            tx.Reason,
            tx.Points,
            tx.CreatedAt.ToLocalTime().ToString("dd MMM yyyy, hh:mm tt"),
            tx.AwardedBy,
            true)).ToList();

        var myIdeas = await _db.Ideas
            .Where(i => i.FinancialYear == targetFy && i.Author.ToLower() == userName.ToLower())
            .OrderByDescending(i => i.Id)
            .ToListAsync();

        var mySubmittedRequests = await _db.Requests
            .Where(r => r.FinancialYear == targetFy && r.SubmittedBy.ToLower() == userName.ToLower())
            .OrderByDescending(r => r.Id)
            .ToListAsync();

        return Ok(new
        {
            UserName = userName,
            FinancialYear = targetFy,
            TotalPoints = totalPoints,
            Badge = currentUser?.Title ?? GamificationService.ComputeBadge(totalPoints),
            Rank = rank,
            HoursSaved = currentUser?.HrsSaved ?? 0,
            RequestsSummary = new
            {
                Total = mySubmittedRequests.Count,
                Pending = mySubmittedRequests.Count(r => r.Status == "open" && !r.IsApproved),
                OpenApproved = mySubmittedRequests.Count(r => r.Status == "open" && r.IsApproved),
                InProgress = mySubmittedRequests.Count(r => r.Status is "picked" or "dev" or "test"),
                Completed = mySubmittedRequests.Count(r => r.Status == "done"),
                Rejected = mySubmittedRequests.Count(r => r.Status == "rejected" || r.Status == "duplicate")
            },
            IdeasSummary = new
            {
                Total = myIdeas.Count,
                Pending = myIdeas.Count(i => !i.Approved && !i.Rejected),
                Accepted = myIdeas.Count(i => i.Approved && !i.Deployed),
                Deployed = myIdeas.Count(i => i.Deployed),
                Declined = myIdeas.Count(i => i.Rejected)
            },
            Transactions = ledger
        });
    }
}
