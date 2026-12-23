using System.Security.Claims;
using System.Text;
using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public record LoginDto(string Identifier, string Password);

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Identifier) || string.IsNullOrWhiteSpace(dto.Password))
            return BadRequest(new { message = "Email/Username and Password are required." });

        var idLower = dto.Identifier.Trim().ToLowerInvariant();
        var user = await _db.UserStats.FirstOrDefaultAsync(u =>
            (u.Email != null && u.Email.ToLower() == idLower) ||
            (u.Username != null && u.Username.ToLower() == idLower) ||
            u.Name.ToLower() == idLower);

        if (user == null || !AuthService.VerifyPassword(user, dto.Password))
            return Unauthorized(new { message = "Invalid email/username or password." });

        var token = AuthService.GenerateJwtToken(user, _config);
        return Ok(new { Token = token, User = MapUser(user) });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();
        return Ok(MapUser(user));
    }

    public record ChangePasswordDto(string CurrentPassword, string NewPassword);

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return Unauthorized();

        if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
            return BadRequest(new { message = "New password must be at least 6 characters." });

        if (!AuthService.VerifyPassword(user, dto.CurrentPassword))
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = AuthService.HashPassword(user, dto.NewPassword);
        user.MustChangePassword = false;
        user.LastUpdated = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var token = AuthService.GenerateJwtToken(user, _config);
        return Ok(new { Token = token, User = MapUser(user) });
    }

    [HttpPost("reset-user-password/{id:int}")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> ResetUserPassword(int id)
    {
        var user = await _db.UserStats.FindAsync(id);
        if (user == null) return NotFound();

        user.PasswordHash = AuthService.HashPassword(user, AuthService.DefaultPassword);
        user.MustChangePassword = true;
        user.LastUpdated = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new { message = $"Password reset to {AuthService.DefaultPassword} for {user.Name}." });
    }

    [HttpGet("team")]
    [Authorize]
    public async Task<IActionResult> GetMyTeam([FromQuery] string? fy)
    {
        var currentUser = await GetCurrentUserAsync();
        if (currentUser == null) return Unauthorized();
        var targetFy = string.IsNullOrWhiteSpace(fy) ? GamificationService.GetCurrentFinancialYear() : fy.Trim();

        var isSes = currentUser.Name.Equals("Ses Priye", StringComparison.OrdinalIgnoreCase)
            || (!string.IsNullOrEmpty(currentUser.Email) && currentUser.Email.Equals("sespriye@kpmg.com", StringComparison.OrdinalIgnoreCase));

        var allUsers = await _db.UserStats.ToListAsync();
        List<UserStat> myTeam;

        if (currentUser.Role == "System Admin" || isSes)
        {
            myTeam = allUsers.Where(u => u.Id != currentUser.Id).ToList();
        }
        else
        {
            // Collect full reporting subtree (direct + indirect reports) from the Org hierarchy
            var visited = new HashSet<int> { currentUser.Id };
            var queue = new Queue<UserStat>();
            queue.Enqueue(currentUser);
            myTeam = new List<UserStat>();

            while (queue.Count > 0)
            {
                var mgr = queue.Dequeue();
                var children = allUsers.Where(u => !visited.Contains(u.Id) && MatchesManager(u, mgr)).ToList();
                foreach (var child in children)
                {
                    visited.Add(child.Id);
                    myTeam.Add(child);
                    queue.Enqueue(child);
                }
            }
        }

        var requests = await _db.Requests
            .Include(r => r.Team)
            .Where(r => r.FinancialYear == targetFy)
            .ToListAsync();
        var ideas = await _db.Ideas
            .Where(i => i.FinancialYear == targetFy)
            .ToListAsync();
        var fyTxs = await _db.PointTransactions
            .Where(p => p.FinancialYear == targetFy)
            .ToListAsync();

        var result = myTeam.Select(m =>
        {
            var mPoints = fyTxs
                .Where(p => p.UserName.Equals(m.Name, StringComparison.OrdinalIgnoreCase))
                .Sum(p => p.Points);
            var mSubmittedReqs = requests.Where(r =>
                r.SubmittedBy.Equals(m.Name, StringComparison.OrdinalIgnoreCase) ||
                (!string.IsNullOrEmpty(m.Email) && string.Equals(r.SubmittedByEmail, m.Email, StringComparison.OrdinalIgnoreCase)))
                .ToList();
            var mIdeas = ideas.Where(i =>
                i.Author.Equals(m.Name, StringComparison.OrdinalIgnoreCase) ||
                (!string.IsNullOrEmpty(m.Email) && string.Equals(i.AuthorEmail, m.Email, StringComparison.OrdinalIgnoreCase)))
                .ToList();

            var mAssignedReqs = requests.Where(r =>
                (!string.IsNullOrWhiteSpace(r.PickedBy) && r.PickedBy.Equals(m.Name, StringComparison.OrdinalIgnoreCase)) ||
                r.Team.Any(t => t.Name.Equals(m.Name, StringComparison.OrdinalIgnoreCase)))
                .ToList();

            var mHrsSaved = Math.Round(mAssignedReqs
                .Where(r => r.Status == "done")
                .Sum(r =>
                {
                    var tm = r.Team.FirstOrDefault(t => t.Name.Equals(m.Name, StringComparison.OrdinalIgnoreCase));
                    var share = tm?.Share ?? 100;
                    return r.Hours * share / 100.0;
                }), 1);

            var workingList = mAssignedReqs
                .Where(r => r.Status == "picked" || r.Status == "dev" || r.Status == "test")
                .ToList();
            var completedWorkCount = mAssignedReqs.Count(r => r.Status == "done");

            return new
            {
                m.Id,
                m.Name,
                m.Email,
                m.Username,
                m.Department,
                m.Designation,
                m.Role,
                m.ManagerName,
                IsDirect = MatchesManager(m, currentUser),
                Points = mPoints,
                HrsSaved = mHrsSaved,
                Title = GamificationService.ComputeBadge(mPoints),
                WorkingCount = workingList.Count,
                CompletedWorkCount = completedWorkCount,
                SubmittedCount = mSubmittedReqs.Count,
                WorkingItems = workingList.Take(3).Select(w => new { Id = w.RequestCode, w.Title, w.Status, w.Progress }),
                TotalRequests = mSubmittedReqs.Count,
                PendingApprovals = mSubmittedReqs.Count(r => !r.IsApproved && r.Status == "open") + mIdeas.Count(i => !i.Approved && !i.Rejected),
                CompletedRequests = mSubmittedReqs.Count(r => r.Status == "done")
            };
        })
        .OrderByDescending(x => x.WorkingCount + x.CompletedWorkCount)
        .ThenByDescending(x => x.IsDirect)
        .ThenBy(x => x.Name)
        .ToList();

        return Ok(result);
    }

    public record ImportCsvDto(string CsvText, string? DefaultPassword);

    [HttpPost("import-users")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> ImportUsers([FromBody] ImportCsvDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.CsvText))
            return BadRequest(new { message = "Please paste CSV or tab-separated Excel data." });

        var lines = dto.CsvText
            .Replace("\r\n", "\n")
            .Replace('\r', '\n')
            .Split('\n', StringSplitOptions.RemoveEmptyEntries);

        if (lines.Length < 2)
            return BadRequest(new { message = "Header row + at least 1 employee row is required." });

        var delimiter = lines[0].Contains('\t') ? '\t' : ',';
        var headers = ParseDelimitedLine(lines[0], delimiter)
            .Select(h => h.Trim().ToLowerInvariant())
            .ToList();

        int FindCol(params string[] candidates)
        {
            foreach (var c in candidates)
            {
                var idx = headers.FindIndex(h => h == c || h.Replace(" ", "") == c.Replace(" ", ""));
                if (idx >= 0) return idx;
            }
            return -1;
        }

        var colName = FindCol("employee name", "name", "full name");
        var colEmail = FindCol("india email", "email", "useremail");
        var colUsername = FindCol("in username", "username");
        var colEmpId = FindCol("ind emp id", "uk emp id", "emp id", "empid");
        var colBu = FindCol("bu", "department", "dept", "queue");
        var colManager = FindCol("pm 1", "manager", "managername", "pm1");
        var colDesig = FindCol("designation", "title");
        var colRole = FindCol("role", "jobrole", "approle");
        var colType = FindCol("type", "group");
        var colLocation = FindCol("location", "current work location");

        if (colName < 0)
            return BadRequest(new { message = "Could not find 'Employee Name' or 'Name' column in header." });

        string Cell(List<string> row, int idx) => idx >= 0 && idx < row.Count ? row[idx].Trim() : string.Empty;

        var passwordToSet = string.IsNullOrWhiteSpace(dto.DefaultPassword) ? AuthService.DefaultPassword : dto.DefaultPassword.Trim();
        var existingUsers = await _db.UserStats.ToListAsync();

        var createdCount = 0;
        var updatedCount = 0;
        var managerNamesFound = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (var i = 1; i < lines.Length; i++)
        {
            var row = ParseDelimitedLine(lines[i], delimiter);
            var rawName = Cell(row, colName);
            if (string.IsNullOrWhiteSpace(rawName)) continue;

            // Normalize "Last, First" -> "First Last" or keep readable
            var cleanName = NormalizeDisplayName(rawName);
            var email = Cell(row, colEmail).ToLowerInvariant();
            var username = Cell(row, colUsername).ToLowerInvariant();
            var empId = Cell(row, colEmpId);
            var bu = Cell(row, colBu);
            var managerRaw = Cell(row, colManager);
            var managerClean = string.IsNullOrWhiteSpace(managerRaw) ? null : NormalizeDisplayName(managerRaw);
            var desig = Cell(row, colDesig);
            var jobRole = Cell(row, colRole);
            var typeVal = Cell(row, colType);
            var location = Cell(row, colLocation);

            if (!string.IsNullOrWhiteSpace(managerClean))
                managerNamesFound.Add(managerClean);

            var inferredRole = InferAppRole(desig, jobRole, typeVal);

            var user = existingUsers.FirstOrDefault(u =>
                (!string.IsNullOrEmpty(email) && string.Equals(u.Email, email, StringComparison.OrdinalIgnoreCase)) ||
                (!string.IsNullOrEmpty(username) && string.Equals(u.Username, username, StringComparison.OrdinalIgnoreCase)) ||
                u.Name.Equals(cleanName, StringComparison.OrdinalIgnoreCase));

            if (user == null)
            {
                user = new UserStat
                {
                    Name = cleanName,
                    EmpId = string.IsNullOrWhiteSpace(empId) ? null : empId,
                    Username = string.IsNullOrWhiteSpace(username) ? null : username,
                    Email = string.IsNullOrWhiteSpace(email) ? null : email,
                    Department = string.IsNullOrWhiteSpace(bu) ? "Operations" : bu,
                    Designation = string.IsNullOrWhiteSpace(desig) ? null : desig,
                    JobRole = string.IsNullOrWhiteSpace(jobRole) ? null : jobRole,
                    Location = string.IsNullOrWhiteSpace(location) ? null : location,
                    ManagerName = managerClean,
                    Role = inferredRole,
                    Title = "Innovator",
                    MustChangePassword = true,
                    LastUpdated = DateTime.UtcNow
                };
                user.PasswordHash = AuthService.HashPassword(user, passwordToSet);
                _db.UserStats.Add(user);
                existingUsers.Add(user);
                createdCount++;
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(empId)) user.EmpId = empId;
                if (!string.IsNullOrWhiteSpace(username)) user.Username = username;
                if (!string.IsNullOrWhiteSpace(email)) user.Email = email;
                if (!string.IsNullOrWhiteSpace(bu)) user.Department = bu;
                if (!string.IsNullOrWhiteSpace(desig)) user.Designation = desig;
                if (!string.IsNullOrWhiteSpace(jobRole)) user.JobRole = jobRole;
                if (!string.IsNullOrWhiteSpace(location)) user.Location = location;
                if (!string.IsNullOrWhiteSpace(managerClean)) user.ManagerName = managerClean;
                if (user.Role != "System Admin") user.Role = inferredRole;
                user.LastUpdated = DateTime.UtcNow;
                updatedCount++;
            }
        }

        // Promote anyone listed as PM 1 (manager) to Leadership (if currently Employee/Developer), and link ManagerEmail
        foreach (var u in existingUsers)
        {
            if (managerNamesFound.Contains(u.Name) && u.Role == "Employee")
            {
                u.Role = "Leadership";
            }
            if (!string.IsNullOrWhiteSpace(u.ManagerName))
            {
                var mgr = existingUsers.FirstOrDefault(m =>
                    m.Name.Equals(u.ManagerName, StringComparison.OrdinalIgnoreCase) ||
                    m.Name.Contains(u.ManagerName, StringComparison.OrdinalIgnoreCase));
                if (mgr != null && !string.IsNullOrWhiteSpace(mgr.Email))
                    u.ManagerEmail = mgr.Email;
            }
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = $"Imported {createdCount} new users and updated {updatedCount} existing users. Default password: {passwordToSet}",
            Created = createdCount,
            Updated = updatedCount
        });
    }

    private async Task<UserStat?> GetCurrentUserAsync()
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(idClaim, out var userId)) return null;
        return await _db.UserStats.FindAsync(userId);
    }

    private static bool MatchesManager(UserStat employee, UserStat manager)
    {
        if (!string.IsNullOrWhiteSpace(employee.ManagerEmail) &&
            !string.IsNullOrWhiteSpace(manager.Email) &&
            employee.ManagerEmail.Equals(manager.Email, StringComparison.OrdinalIgnoreCase))
            return true;

        if (!string.IsNullOrWhiteSpace(employee.ManagerName) &&
            employee.ManagerName.Equals(manager.Name, StringComparison.OrdinalIgnoreCase))
            return true;

        return false;
    }

    private static string InferAppRole(string desig, string jobRole, string typeVal)
    {
        var combined = $"{desig} {jobRole} {typeVal}".ToLowerInvariant();
        if (combined.Contains("director") || combined.Contains("management") || combined.Contains("manager"))
            return "Leadership";
        if (combined.Contains("developer") || combined.Contains("automate") || combined.Contains("power"))
            return "Developer";
        return "Employee";
    }

    private static string NormalizeDisplayName(string raw)
    {
        var trimmed = System.Text.RegularExpressions.Regex.Replace(raw.Trim(), @"\s+", " ");
        if (!trimmed.Contains(',')) return trimmed;
        var parts = trimmed.Split(',', 2, StringSplitOptions.TrimEntries);
        return parts.Length == 2 && !string.IsNullOrWhiteSpace(parts[1])
            ? $"{parts[1]} {parts[0]}"
            : trimmed;
    }

    private static List<string> ParseDelimitedLine(string line, char delimiter)
    {
        var result = new List<string>();
        var current = new StringBuilder();
        var inQuotes = false;

        for (var i = 0; i < line.Length; i++)
        {
            var c = line[i];
            if (c == '"')
            {
                if (inQuotes && i + 1 < line.Length && line[i + 1] == '"')
                {
                    current.Append('"');
                    i++;
                }
                else
                {
                    inQuotes = !inQuotes;
                }
            }
            else if (c == delimiter && !inQuotes)
            {
                result.Add(current.ToString());
                current.Clear();
            }
            else
            {
                current.Append(c);
            }
        }
        result.Add(current.ToString());
        return result;
    }

    public static object MapUser(UserStat u) => new
    {
        u.Id,
        u.EmpId,
        u.Name,
        u.Username,
        u.Email,
        u.Department,
        u.Designation,
        u.JobRole,
        u.Location,
        u.ManagerName,
        u.ManagerEmail,
        u.Role,
        u.MustChangePassword,
        u.Points,
        u.Apps,
        u.Flows,
        u.HrsSaved,
        u.Title
    };
}
