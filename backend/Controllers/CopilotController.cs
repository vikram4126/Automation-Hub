using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CopilotController : ControllerBase
{
    private readonly AppDbContext _db;

    public CopilotController(AppDbContext db) => _db = db;

    public record AnalyzeDto(string Description);

    [HttpPost("analyze")]
    public async Task<IActionResult> Analyze([FromBody] AnalyzeDto dto)
    {
        var text = (dto.Description ?? string.Empty).ToLowerInvariant();
        if (text.Length < 10)
            return Ok(null);

        var rules = await _db.CopilotRules.ToListAsync();

        var dupRule = rules
            .Where(r => r.RuleType == "DuplicateCheck")
            .FirstOrDefault(r => SplitKeywords(r.Keywords).Any(kw => text.Contains(kw)));

        var techRule = rules
            .Where(r => r.RuleType == "TechRecommendation")
            .FirstOrDefault(r => SplitKeywords(r.Keywords).Any(kw => text.Contains(kw)));

        return Ok(new
        {
            Tech = techRule?.SuggestedTech ?? "Power Automate + SharePoint",
            Comp = techRule?.Complexity ?? "Medium",
            Time = techRule?.Timeline ?? "2-3 Weeks",
            Message = techRule?.Message ?? "Based on your input, a standard approval or tracking workflow is recommended.",
            Duplicate = dupRule?.ProjectName,
            DuplicateDev = dupRule?.OriginalDeveloper,
            DuplicateRef = dupRule?.OriginalRequestRef
        });
    }

    [HttpGet("rules")]
    public async Task<IActionResult> GetRules()
    {
        var rules = await _db.CopilotRules.OrderBy(r => r.Id).ToListAsync();
        return Ok(rules);
    }

    [HttpPost("rules")]
    public async Task<IActionResult> CreateRule([FromBody] CopilotRule rule)
    {
        if (string.IsNullOrWhiteSpace(rule.RuleName) || string.IsNullOrWhiteSpace(rule.Keywords))
            return BadRequest(new { message = "RuleName and Keywords are required." });

        _db.CopilotRules.Add(rule);
        await _db.SaveChangesAsync();
        return Ok(rule);
    }

    [HttpDelete("rules/{id:int}")]
    public async Task<IActionResult> DeleteRule(int id)
    {
        var rule = await _db.CopilotRules.FindAsync(id);
        if (rule == null) return NotFound();

        _db.CopilotRules.Remove(rule);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static IEnumerable<string> SplitKeywords(string keywords) =>
        keywords.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(k => k.ToLowerInvariant());
}
