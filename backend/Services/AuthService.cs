using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AutomationHub.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace AutomationHub.Api.Services;

public static class AuthService
{
    public const string DefaultPassword = "Wecome@123";
    private static readonly PasswordHasher<UserStat> Hasher = new();

    public static string HashPassword(UserStat user, string password) =>
        Hasher.HashPassword(user, password);

    public static bool VerifyPassword(UserStat user, string password)
    {
        if (string.IsNullOrWhiteSpace(user.PasswordHash)) return false;
        var result = Hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        return result == PasswordVerificationResult.Success || result == PasswordVerificationResult.SuccessRehashNeeded;
    }

    public static string GenerateJwtToken(UserStat user, IConfiguration config)
    {
        var secret = config["Jwt:Key"] ?? "AutomationHub_SuperSecret_LocalKey_ChangeInProd_2026!";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Name),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Role, user.Role),
            new("username", user.Username ?? string.Empty),
            new("department", user.Department),
            new("managerName", user.ManagerName ?? string.Empty),
            new("managerEmail", user.ManagerEmail ?? string.Empty),
            new("mustChangePassword", user.MustChangePassword.ToString().ToLowerInvariant())
        };

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"] ?? "AutomationHub",
            audience: config["Jwt:Audience"] ?? "AutomationHubUsers",
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
