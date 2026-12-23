using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Services;

public static class GamificationService
{
    public static string GetFinancialYear(DateTime date)
    {
        var local = date.Kind == DateTimeKind.Utc ? date.ToLocalTime() : date;
        var startYear = local.Month >= 10 ? local.Year : local.Year - 1;
        return $"FY {startYear}-{(startYear + 1) % 100:D2}";
    }

    public static string GetCurrentFinancialYear() => GetFinancialYear(DateTime.Now);

    public static int ParseFyStartYear(string? fy)
    {
        if (string.IsNullOrWhiteSpace(fy)) return 0;
        var clean = fy.Replace("FY", "", StringComparison.OrdinalIgnoreCase).Trim();
        var dash = clean.IndexOf('-');
        var yearPart = dash > 0 ? clean[..dash] : clean;
        return int.TryParse(yearPart.Trim(), out var yr) ? yr : 0;
    }

    public static int GetFrequencyMultiplier(string? frequency) => frequency switch
    {
        "Daily" => 250,
        "Weekly" => 52,
        "Monthly" => 12,
        _ => 1
    };

    public static int GetComplexityBonus(string? complexity) => complexity switch
    {
        "Low" or "Simple" => 100,
        "Medium" => 250,
        "High" or "Very High" => 500,
        _ => 100
    };

    public static string ComputeBadge(int points) => points switch
    {
        >= 5000 => "Automation Hero",
        >= 3000 => "Flow Expert",
        >= 1000 => "Rising Star",
        _ => "Innovator"
    };

    public static async Task AwardPointsAsync(
        AppDbContext db,
        string rawName,
        int pointsToAdd,
        double hrsToAdd = 0,
        int appsToAdd = 0,
        int flowsToAdd = 0,
        string? category = null,
        string? referenceCode = null,
        string? title = null,
        string? reason = null,
        string? awardedBy = null,
        string? financialYear = null)
    {
        if (string.IsNullOrWhiteSpace(rawName)) return;

        // Normalize names like "Vikram (Dev)" -> "Vikram" when matching existing leaderboard entries
        var normalized = rawName.Split('(')[0].Trim();
        var user = await db.UserStats.FirstOrDefaultAsync(u =>
            u.Name.ToLower() == rawName.ToLower() ||
            u.Name.ToLower() == normalized.ToLower());

        var targetName = user?.Name ?? normalized;

        if (user == null)
        {
            user = new UserStat
            {
                Name = normalized,
                Role = "Developer",
                Points = Math.Max(0, pointsToAdd),
                HrsSaved = Math.Max(0, hrsToAdd),
                Apps = Math.Max(0, appsToAdd),
                Flows = Math.Max(0, flowsToAdd),
                Title = ComputeBadge(Math.Max(0, pointsToAdd)),
                LastUpdated = DateTime.UtcNow
            };
            db.UserStats.Add(user);
        }
        else
        {
            user.Points += pointsToAdd;
            user.HrsSaved = Math.Round(user.HrsSaved + hrsToAdd, 1);
            user.Apps += appsToAdd;
            user.Flows += flowsToAdd;
            user.Title = ComputeBadge(user.Points);
            user.LastUpdated = DateTime.UtcNow;
        }

        if (pointsToAdd > 0 && !string.IsNullOrWhiteSpace(reason))
        {
            db.PointTransactions.Add(new PointTransaction
            {
                UserName = targetName,
                Points = pointsToAdd,
                Category = string.IsNullOrWhiteSpace(category) ? "Achievement" : category,
                ReferenceCode = referenceCode ?? string.Empty,
                Title = title ?? string.Empty,
                Reason = reason,
                AwardedBy = awardedBy,
                FinancialYear = string.IsNullOrWhiteSpace(financialYear) ? GetCurrentFinancialYear() : financialYear,
                CreatedAt = DateTime.UtcNow
            });
        }
    }
}
