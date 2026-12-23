using System.Text;
using AutomationHub.Api.Data;
using AutomationHub.Api.Models;
using AutomationHub.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var dbPath = Path.Combine(builder.Environment.ContentRootPath, "automationhub.db");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite($"Data Source={dbPath}"));

var jwtSecret = builder.Configuration["Jwt:Key"] ?? "AutomationHub_SuperSecret_LocalKey_ChangeInProd_2026!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "AutomationHub";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "AutomationHubUsers";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
        };
    });

builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:4173")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    DbSeeder.Seed(db);

    if (args.Contains("--reset-all-passwords"))
    {
        var users = db.UserStats.ToList();
        foreach (var u in users)
        {
            u.PasswordHash = AuthService.HashPassword(u, AuthService.DefaultPassword);
            u.MustChangePassword = true;
            u.LastUpdated = DateTime.UtcNow;
        }
        db.SaveChanges();
        Console.WriteLine($"Reset password to {AuthService.DefaultPassword} for {users.Count} users.");
        return;
    }

    if (args.Contains("--sync-leadership"))
    {
        void UpsertLeader(string name, string username, string email, string designation, string? managerName, string? managerEmail, string location, int defaultPoints)
        {
            var existing = db.UserStats.FirstOrDefault(u =>
                u.Name.ToLower() == name.ToLower() ||
                (u.Email != null && u.Email.ToLower() == email.ToLower()));

            if (existing == null)
            {
                existing = new UserStat
                {
                    Name = name,
                    Username = username,
                    Email = email,
                    Department = "Management",
                    ManagerName = managerName,
                    ManagerEmail = managerEmail,
                    Designation = designation,
                    JobRole = "Management",
                    Location = location,
                    Role = "Leadership",
                    Points = defaultPoints,
                    Title = GamificationService.ComputeBadge(defaultPoints),
                    MustChangePassword = true,
                    LastUpdated = DateTime.UtcNow
                };
                existing.PasswordHash = AuthService.HashPassword(existing, AuthService.DefaultPassword);
                db.UserStats.Add(existing);
            }
            else
            {
                existing.Email = email;
                existing.Username = username;
                existing.Designation = designation;
                existing.ManagerName = managerName;
                existing.ManagerEmail = managerEmail;
                existing.Role = "Leadership";
                existing.LastUpdated = DateTime.UtcNow;
            }
        }

        UpsertLeader("Ritesh Chopra", "riteshchopra", "riteshchopra@kpmg.com", "Partner", null, null, "Gurugram", 0);
        UpsertLeader("Shantanu Rawat", "shantanurawat", "shantanurawat@kpmg.com", "Associate Partner", "Ritesh Chopra", "riteshchopra@kpmg.com", "Gurugram", 0);
        UpsertLeader("Krishna Venkatrangan", "krishnavenkatrangan", "krishnavenkatrangan@kpmg.com", "Director", "Shantanu Rawat", "shantanurawat@kpmg.com", "Bangalore", 0);
        UpsertLeader("Sathiya Ayyan", "sathiyaayyan", "sathiyaayyan@kpmg.com", "Associate Director", "Krishna Venkatrangan", "krishnavenkatrangan@kpmg.com", "Bangalore", 0);
        UpsertLeader("Kumaran Devarajan", "dkumaran", "dkumaran@kpmg.com", "Associate Director", "Krishna Venkatrangan", "krishnavenkatrangan@kpmg.com", "Bangalore", 0);

        db.SaveChanges();
        Console.WriteLine($"Synced leadership hierarchy. Total users: {db.UserStats.Count()}");
        return;
    }

    if (args.Contains("--reset-fresh"))
    {
        db.PointTransactions.RemoveRange(db.PointTransactions);
        db.IdeaVotes.RemoveRange(db.IdeaVotes);
        db.IdeaComments.RemoveRange(db.IdeaComments);
        db.Ideas.RemoveRange(db.Ideas);
        db.RequestAttachments.RemoveRange(db.RequestAttachments);
        db.RequestTeamMembers.RemoveRange(db.RequestTeamMembers);
        db.Requests.RemoveRange(db.Requests);
        db.CopilotRules.RemoveRange(db.CopilotRules.Where(r => r.RuleType == "DuplicateCheck"));

        foreach (var u in db.UserStats)
        {
            u.Points = 0;
            u.Apps = 0;
            u.Flows = 0;
            u.HrsSaved = 0;
            u.Title = "Innovator";
            u.LastUpdated = DateTime.UtcNow;
        }

        db.SaveChanges();
        DbSeeder.Seed(db);
        Console.WriteLine($"Database reset cleanly. Users kept: {db.UserStats.Count()} (0 pts, 0 requests, 0 ideas).");
        return;
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("FrontendPolicy");
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapFallbackToFile("index.html");

app.Run();
