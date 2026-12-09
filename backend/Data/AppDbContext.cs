using AutomationHub.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Idea> Ideas => Set<Idea>();
    public DbSet<IdeaComment> IdeaComments => Set<IdeaComment>();
    public DbSet<AutomationRequest> Requests => Set<AutomationRequest>();
    public DbSet<RequestTeamMember> RequestTeamMembers => Set<RequestTeamMember>();
    public DbSet<UserStat> UserStats => Set<UserStat>();
    public DbSet<CopilotRule> CopilotRules => Set<CopilotRule>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Idea>()
            .HasMany(i => i.CommentsList)
            .WithOne()
            .HasForeignKey(c => c.IdeaId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<AutomationRequest>()
            .HasIndex(r => r.RequestCode)
            .IsUnique();

        modelBuilder.Entity<AutomationRequest>()
            .HasMany(r => r.Team)
            .WithOne()
            .HasForeignKey(t => t.AutomationRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<UserStat>()
            .HasIndex(u => u.Name)
            .IsUnique();
    }
}
