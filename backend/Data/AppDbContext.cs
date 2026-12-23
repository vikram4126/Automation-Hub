using AutomationHub.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Idea> Ideas => Set<Idea>();
    public DbSet<IdeaComment> IdeaComments => Set<IdeaComment>();
    public DbSet<IdeaVote> IdeaVotes => Set<IdeaVote>();
    public DbSet<AutomationRequest> Requests => Set<AutomationRequest>();
    public DbSet<RequestTeamMember> RequestTeamMembers => Set<RequestTeamMember>();
    public DbSet<RequestAttachment> RequestAttachments => Set<RequestAttachment>();
    public DbSet<UserStat> UserStats => Set<UserStat>();
    public DbSet<CopilotRule> CopilotRules => Set<CopilotRule>();
    public DbSet<PointTransaction> PointTransactions => Set<PointTransaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Idea>()
            .HasMany(i => i.CommentsList)
            .WithOne()
            .HasForeignKey(c => c.IdeaId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Idea>()
            .HasMany(i => i.VotesList)
            .WithOne()
            .HasForeignKey(v => v.IdeaId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<IdeaVote>()
            .HasIndex(v => new { v.IdeaId, v.VoterIdentifier })
            .IsUnique();

        modelBuilder.Entity<AutomationRequest>()
            .HasIndex(r => r.RequestCode)
            .IsUnique();

        modelBuilder.Entity<AutomationRequest>()
            .HasMany(r => r.Team)
            .WithOne()
            .HasForeignKey(t => t.AutomationRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<AutomationRequest>()
            .HasMany(r => r.AttachmentsList)
            .WithOne()
            .HasForeignKey(a => a.AutomationRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<UserStat>()
            .HasIndex(u => u.Name)
            .IsUnique();

        modelBuilder.Entity<UserStat>()
            .HasIndex(u => u.Email);

        modelBuilder.Entity<UserStat>()
            .HasIndex(u => u.Username);

        modelBuilder.Entity<PointTransaction>()
            .HasIndex(p => p.UserName);
    }
}
