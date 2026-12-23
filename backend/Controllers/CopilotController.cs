using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CopilotController : ControllerBase
{
    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "the", "and", "for", "with", "from", "into", "this", "that", "have", "has", "had",
        "need", "want", "would", "like", "can", "will", "should", "could", "tool", "app",
        "application", "project", "process", "automation", "automate", "automated", "request",
        "manual", "task", "tasks", "team", "work", "system", "data", "file", "files",
        "make", "create", "build", "help", "using", "user", "users", "already", "new",
        "please", "every", "day", "daily", "weekly", "monthly", "hours", "time"
    };

    private readonly AppDbContext _db;

    public CopilotController(AppDbContext db) => _db = db;

    public record AnalyzeDto(string? Title, string? Description);

    [HttpPost("analyze")]
    public async Task<IActionResult> Analyze([FromBody] AnalyzeDto dto)
    {
        var title = (dto.Title ?? string.Empty).Trim();
        var desc = (dto.Description ?? string.Empty).Trim();
        var combined = $"{title} {desc}".Trim();

        if (combined.Length < 4)
            return Ok(null);

        var titleWords = Tokenize(title);
        var descWords = Tokenize(desc);
        var queryTokens = titleWords.Concat(descWords).Distinct().ToList();
        var fullTextLower = combined.ToLowerInvariant();

        var requests = await _db.Requests
            .Include(r => r.Team)
            .Where(r => r.Status != "rejected" && r.Status != "closed-duplicate" && r.Status != "duplicate")
            .ToListAsync();

        var rules = await _db.CopilotRules.ToListAsync();
        var users = await _db.UserStats.ToListAsync();
        var emailByName = users
            .Where(u => !string.IsNullOrWhiteSpace(u.Email))
            .GroupBy(u => u.Name, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(g => g.Key, g => g.First().Email!, StringComparer.OrdinalIgnoreCase);

        var matches = new List<(int Score, AutomationRequest Req, List<string> MatchedKeywords)>();

        foreach (var req in requests)
        {
            var reqTitleLower = req.Title.ToLowerInvariant();
            var reqTitleTokens = Tokenize(req.Title).ToHashSet();
            var reqBodyTokens = Tokenize($"{req.Desc} {req.Category} {req.IdealSolution} {req.AiTech} {req.TechnologiesUsed} {req.Dept}").ToHashSet();

            var matched = new List<string>();
            int score = 0;

            foreach (var tok in queryTokens)
            {
                var stem = Stem(tok);
                if (reqTitleTokens.Contains(tok) || reqTitleLower.Contains(tok) || reqTitleTokens.Any(t =>
                    Stem(t) == stem ||
                    (stem.Length >= 4 && t.StartsWith(stem)) ||
                    (Stem(t).Length >= 4 && tok.StartsWith(Stem(t)))))
                {
                    score += 3;
                    matched.Add(tok);
                }
                else if (reqBodyTokens.Contains(tok) || reqBodyTokens.Any(t => Stem(t) == stem))
                {
                    score += 1;
                    matched.Add(tok);
                }
            }

            // Also match if Copilot DuplicateCheck rule points to this request
            var matchingDupRule = rules.FirstOrDefault(r =>
                r.RuleType == "DuplicateCheck" &&
                string.Equals(r.OriginalRequestRef, req.RequestCode, StringComparison.OrdinalIgnoreCase) &&
                SplitKeywords(r.Keywords).Any(kw => fullTextLower.Contains(kw)));

            if (matchingDupRule != null)
            {
                score += 4;
                foreach (var kw in SplitKeywords(matchingDupRule.Keywords).Where(kw => fullTextLower.Contains(kw)))
                {
                    if (!matched.Contains(kw)) matched.Add(kw);
                }
            }

            // Require either a Title match (>= 3) or >= 2 matching content words
            if (score >= 3 || (matched.Count >= 2 && score >= 2))
            {
                matches.Add((score, req, matched.Distinct().Take(5).ToList()));
            }
        }

        var topMatches = matches
            .OrderByDescending(m => m.Score)
            .ThenByDescending(m => m.Req.Status == "done")
            .Take(4)
            .Select(m =>
            {
                var r = m.Req;
                var pickedDev = !string.IsNullOrWhiteSpace(r.PickedBy)
                    ? r.PickedBy
                    : r.Team.FirstOrDefault()?.Name;
                var isAssignedDeveloper = !string.IsNullOrWhiteSpace(pickedDev);
                var contactPerson = isAssignedDeveloper ? pickedDev! : r.SubmittedBy;

                emailByName.TryGetValue(contactPerson, out var devEmail);
                devEmail ??= !isAssignedDeveloper ? r.SubmittedByEmail : null;

                var statusLabel = r.Status switch
                {
                    "done" => "Completed (Already Built)",
                    "dev" or "picked" or "test" => "In Progress",
                    "pending-approval" => "Pending Approval",
                    _ => "Open Request"
                };

                return new
                {
                    requestCode = r.RequestCode,
                    title = r.Title,
                    status = r.Status,
                    statusLabel,
                    developer = contactPerson,
                    developerEmail = devEmail,
                    isAssignedDeveloper,
                    dept = r.Dept,
                    technologiesUsed = !string.IsNullOrWhiteSpace(r.TechnologiesUsed) ? r.TechnologiesUsed : r.Category,
                    desc = r.Desc.Length > 130 ? $"{r.Desc[..127]}..." : r.Desc,
                    matchedKeywords = m.MatchedKeywords
                };
            })
            .ToList();

        // Fallback custom DuplicateCheck rule not linked to a seeded request
        var customDupRule = topMatches.Count == 0
            ? rules.Where(r => r.RuleType == "DuplicateCheck")
                   .FirstOrDefault(r => SplitKeywords(r.Keywords).Any(kw => fullTextLower.Contains(kw)))
            : null;

        var techRule = rules
            .Where(r => r.RuleType == "TechRecommendation")
            .FirstOrDefault(r => SplitKeywords(r.Keywords).Any(kw => fullTextLower.Contains(kw)));

        var firstMatch = topMatches.FirstOrDefault();

        return Ok(new
        {
            SimilarProjects = topMatches,
            Tech = techRule?.SuggestedTech ?? firstMatch?.technologiesUsed ?? "TBD (Dev to select)",
            Comp = techRule?.Complexity ?? "Medium",
            Time = techRule?.Timeline ?? "2-3 Weeks",
            Message = techRule?.Message ?? "Check the matching project(s) below and connect with the developer before submitting.",
            Duplicate = firstMatch?.title ?? customDupRule?.ProjectName,
            DuplicateDev = firstMatch?.developer ?? customDupRule?.OriginalDeveloper,
            DuplicateDevEmail = firstMatch?.developerEmail,
            DuplicateRef = firstMatch?.requestCode ?? customDupRule?.OriginalRequestRef
        });
    }

    [HttpGet("rules")]
    public async Task<IActionResult> GetRules()
    {
        var rules = await _db.CopilotRules.OrderBy(r => r.Id).ToListAsync();
        return Ok(rules);
    }

    [HttpPost("rules")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> CreateRule([FromBody] CopilotRule rule)
    {
        if (string.IsNullOrWhiteSpace(rule.RuleName) || string.IsNullOrWhiteSpace(rule.Keywords))
            return BadRequest(new { message = "RuleName and Keywords are required." });

        _db.CopilotRules.Add(rule);
        await _db.SaveChangesAsync();
        return Ok(rule);
    }

    [HttpDelete("rules/{id:int}")]
    [Authorize(Roles = "System Admin")]
    public async Task<IActionResult> DeleteRule(int id)
    {
        var rule = await _db.CopilotRules.FindAsync(id);
        if (rule == null) return NotFound();

        _db.CopilotRules.Remove(rule);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static string Stem(string word)
    {
        if (word.Length > 5 && (word.EndsWith("ing") || word.EndsWith("ion") || word.EndsWith("ers")))
            return word[..^3];
        if (word.Length > 4 && (word.EndsWith("ed") || word.EndsWith("es") || word.EndsWith("er") || word.EndsWith("or")))
            return word[..^2];
        if (word.Length > 3 && word.EndsWith("s"))
            return word[..^1];
        return word;
    }

    private static List<string> Tokenize(string input)
    {
        if (string.IsNullOrWhiteSpace(input)) return new List<string>();
        return input
            .ToLowerInvariant()
            .Split(new[] { ' ', '\t', '\r', '\n', ',', '.', '/', '-', '_', '(', ')', ':', ';', '!', '?' }, StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length >= 3 && !StopWords.Contains(w))
            .Distinct()
            .ToList();
    }

    private static IEnumerable<string> SplitKeywords(string keywords) =>
        keywords.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(k => k.ToLowerInvariant());
}
