using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Services;

public static class GamificationService
{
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

    public static async Task AwardPointsAsync(AppDbContext db, string rawName, int pointsToAdd, double hrsToAdd = 0, int appsToAdd = 0, int flowsToAdd = 0)
    {
        if (string.IsNullOrWhiteSpace(rawName)) return;

        // Normalize names like "Vikram (Dev)" -> "Vikram" when matching existing leaderboard entries
        var normalized = rawName.Split('(')[0].Trim();
        var user = await db.UserStats.FirstOrDefaultAsync(u =>
            u.Name.ToLower() == rawName.ToLower() ||
            u.Name.ToLower() == normalized.ToLower());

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
    }
}
