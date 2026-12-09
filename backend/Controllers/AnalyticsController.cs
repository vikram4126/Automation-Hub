using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AnalyticsController(AppDbContext db) => _db = db;

    [HttpGet("leaderboard")]
    public async Task<IActionResult> GetLeaderboard()
    {
        var users = await _db.UserStats
            .OrderByDescending(u => u.Points)
            .ToListAsync();

        var ranked = users.Select((u, index) => new
        {
            Rank = index + 1,
            u.Id,
            u.Name,
            u.Role,
            u.Points,
            u.Apps,
            u.Flows,
            u.HrsSaved,
            u.Title
        });

        return Ok(ranked);
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.UserStats.OrderBy(u => u.Name).ToListAsync();
        return Ok(users);
    }

    public record CreateUserDto(string Name, string? Role);

    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "Name is required." });

        var name = dto.Name.Trim();
        if (await _db.UserStats.AnyAsync(u => u.Name.ToLower() == name.ToLower()))
            return Conflict(new { message = "User already exists." });

        var user = new UserStat
        {
            Name = name,
            Role = string.IsNullOrWhiteSpace(dto.Role) ? "Developer" : dto.Role.Trim(),
            Points = 0,
            Title = "Innovator",
            LastUpdated = DateTime.UtcNow
        };
        _db.UserStats.Add(user);
        await _db.SaveChangesAsync();
        return Ok(user);
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard([FromQuery] string? userName = "Rahul Sharma")
    {
        var requests = await _db.Requests.Include(r => r.Team).ToListAsync();
        var ideas = await _db.Ideas.ToListAsync();
        var currentUser = await _db.UserStats.FirstOrDefaultAsync(u =>
            u.Name.ToLower() == (userName ?? "Rahul Sharma").ToLower());

        var totalHoursSaved = Math.Round(requests.Where(r => r.Status != "duplicate").Sum(r => r.Hours));
        var activeProjects = requests.Count(r => r.Status != "duplicate");
        var deptCount = requests.Select(r => r.Dept).Distinct().Count();

        var deptData = requests
            .Where(r => r.Status != "duplicate")
            .GroupBy(r => r.Dept)
            .Select(g => new { Name = g.Key, Value = Math.Round(g.Sum(x => x.Hours)) })
            .OrderByDescending(x => x.Value)
            .Take(6)
            .ToList();

        var recentActivity = requests
            .OrderByDescending(r => r.Id)
            .Take(4)
            .Select(r => new
            {
                r.Id,
                r.Title,
                Status = r.Status == "done" ? "Completed" : (r.Status == "open" ? "Submitted" : "In Progress"),
                Time = r.DateLabel,
                User = r.PickedBy ?? r.SubmittedBy
            });

        var myOpenRequests = requests.Count(r =>
            r.SubmittedBy.Equals(userName, StringComparison.OrdinalIgnoreCase) && r.Status != "done" && r.Status != "duplicate");
        var myInDev = requests.Count(r =>
            r.SubmittedBy.Equals(userName, StringComparison.OrdinalIgnoreCase) && (r.Status == "dev" || r.Status == "test"));
        var myIdeasCount = ideas.Count;
        var myApprovedIdeas = ideas.Count(i => i.Approved);

        var executiveData = new[]
        {
            new { name = "Oct", requests = 28, completed = 18, roi = 320 },
            new { name = "Nov", requests = 35, completed = 24, roi = 480 },
            new { name = "Dec", requests = 22, completed = 19, roi = 390 },
            new { name = "Jan", requests = 45, completed = 30, roi = 600 },
            new { name = "Feb", requests = 52, completed = 38, roi = 780 },
            new { name = "Mar", requests = 61, completed = 47, roi = 1050 },
            new { name = "Apr", requests = 70, completed = 55, roi = 1200 },
            new { name = "May", requests = 78, completed = 63, roi = 1450 },
            new { name = "Jun", requests = 85 + requests.Count, completed = 72 + requests.Count(r => r.Status == "done"), roi = (int)Math.Max(1800, totalHoursSaved) }
        };

        return Ok(new
        {
            TotalHoursSaved = totalHoursSaved,
            EstFinancialValue = Math.Round(totalHoursSaved * 40 / 1000.0),
            ActiveProjects = activeProjects,
            DeptCount = deptCount,
            DeptData = deptData,
            ExecutiveData = executiveData,
            RecentActivity = recentActivity,
            MyStats = new
            {
                OpenRequests = myOpenRequests,
                InDevelopment = myInDev,
                IdeasSubmitted = myIdeasCount,
                ApprovedIdeas = myApprovedIdeas,
                HoursSaved = currentUser?.HrsSaved ?? 45,
                Points = currentUser?.Points ?? 450,
                Badge = currentUser?.Title ?? GamificationService.ComputeBadge(currentUser?.Points ?? 450)
            }
        });
    }

    [HttpGet("reports")]
    public async Task<IActionResult> GetReports()
    {
        var requests = await _db.Requests.Include(r => r.Team).Where(r => r.Status != "duplicate").ToListAsync();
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

        var monthlyData = new[]
        {
            new { name = "Oct", requests = 28, timeSaved = 320 },
            new { name = "Nov", requests = 35, timeSaved = 480 },
            new { name = "Dec", requests = 22, timeSaved = 390 },
            new { name = "Jan", requests = 45, timeSaved = 600 },
            new { name = "Feb", requests = 52, timeSaved = 780 },
            new { name = "Mar", requests = 61, timeSaved = 1050 },
            new { name = "Apr", requests = 70, timeSaved = 1200 },
            new { name = "May", requests = 78, timeSaved = 1450 },
            new { name = "Jun", requests = 85 + requests.Count, timeSaved = (int)Math.Round(requests.Sum(r => r.Hours)) },
            new { name = "Jul", requests = 0, timeSaved = 0 },
            new { name = "Aug", requests = 0, timeSaved = 0 },
            new { name = "Sep", requests = 0, timeSaved = 0 }
        };

        return Ok(new
        {
            DeptBreakdown = deptBreakdown,
            TechBreakdown = techBreakdown,
            MonthlyData = monthlyData,
            TableData = tableData
        });
    }
}
