using AutomationHub.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AutomationHub.Api.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext db)
    {
        db.Database.EnsureCreated();
        EnsureColumnExists(db, "Requests", "TargetDeveloper", "TEXT NULL");
        EnsureColumnExists(db, "Requests", "ProjectUrl", "TEXT NULL");
        EnsureColumnExists(db, "Requests", "LastUpdatedAt", "TEXT NULL");
        EnsureColumnExists(db, "Requests", "LastUpdatedBy", "TEXT NULL");
        EnsureColumnExists(db, "Requests", "LastActivitySummary", "TEXT NULL");
        EnsureColumnExists(db, "Ideas", "Rejected", "INTEGER NOT NULL DEFAULT 0");
        EnsureColumnExists(db, "Ideas", "RejectionReason", "TEXT NULL");
        EnsureColumnExists(db, "Ideas", "RejectedBy", "TEXT NULL");
        EnsureColumnExists(db, "Ideas", "RejectedAt", "TEXT NULL");
        EnsureIdeaVotesTableExists(db);
        EnsurePointTransactionsTableExists(db);
        EnsureColumnExists(db, "Requests", "FinancialYear", "TEXT NOT NULL DEFAULT ''");
        EnsureColumnExists(db, "Ideas", "FinancialYear", "TEXT NOT NULL DEFAULT ''");
        EnsureColumnExists(db, "PointTransactions", "FinancialYear", "TEXT NOT NULL DEFAULT ''");
        var currentFy = AutomationHub.Api.Services.GamificationService.GetCurrentFinancialYear();
        db.Database.ExecuteSqlRaw("UPDATE \"Ideas\" SET \"Pts\" = 0 WHERE \"Approved\" = 0 AND \"Rejected\" = 0 AND \"Pts\" = 10;");
        db.Database.ExecuteSqlRaw("UPDATE \"Requests\" SET \"FinancialYear\" = {0} WHERE \"FinancialYear\" = '' OR \"FinancialYear\" IS NULL;", currentFy);
        db.Database.ExecuteSqlRaw("UPDATE \"Ideas\" SET \"FinancialYear\" = {0} WHERE \"FinancialYear\" = '' OR \"FinancialYear\" IS NULL;", currentFy);
        db.Database.ExecuteSqlRaw("UPDATE \"PointTransactions\" SET \"FinancialYear\" = {0} WHERE \"FinancialYear\" = '' OR \"FinancialYear\" IS NULL;", currentFy);

        if (!db.UserStats.Any())
        {
            db.UserStats.AddRange(EmployeeSeedData.BuildEmployees());
        }

        if (!db.CopilotRules.Any())
        {
            db.CopilotRules.AddRange(
                new CopilotRule
                {
                    RuleName = "Email & Excel Automation",
                    Keywords = "excel,email,attachment,pdf",
                    RuleType = "TechRecommendation",
                    SuggestedTech = "Power Automate (Cloud Flow)",
                    Complexity = "Low",
                    Timeline = "1 Week",
                    Message = "Since you mentioned emails/Excel, Power Automate is perfect for background data processing and extraction."
                },
                new CopilotRule
                {
                    RuleName = "Forms & Data Entry Apps",
                    Keywords = "form,app,data entry,screen",
                    RuleType = "TechRecommendation",
                    SuggestedTech = "Power Apps (Canvas App)",
                    Complexity = "High",
                    Timeline = "4 Weeks",
                    Message = "A custom Power App will give you the UI forms and data validation needed for this process."
                },
                new CopilotRule
                {
                    RuleName = "Reports & Analytics",
                    Keywords = "report,dashboard,chart,kpi",
                    RuleType = "TechRecommendation",
                    SuggestedTech = "Power BI Dashboard",
                    Complexity = "Medium",
                    Timeline = "2 Weeks",
                    Message = "Power BI is the ideal tool for visualizing the reports and KPIs you described."
                },
                new CopilotRule
                {
                    RuleName = "Pro-Code Web Applications",
                    Keywords = "react,custom,website",
                    RuleType = "TechRecommendation",
                    SuggestedTech = "Custom React Web App",
                    Complexity = "Very High",
                    Timeline = "6+ Weeks",
                    Message = "This sounds like a highly custom requirement. A Pro-Code React application is recommended over low-code."
                }
            );
        }

        db.SaveChanges();
        SeedArchiveFy2526(db);
    }

    public static void SeedArchiveFy2526(AppDbContext db)
    {
        const string fy = "FY 2025-26";
        if (db.Requests.Any(r => r.FinancialYear == fy)) return;

        var archivedRequests = new List<AutomationRequest>
        {
            new()
            {
                RequestCode = "FY25-001",
                Title = "Microsite Builder Portal",
                Category = "React",
                TechnologiesUsed = "React, .NetCore",
                Priority = "High",
                Status = "done",
                Hours = 240,
                DateLabel = "Oct 12, 2025",
                SubmittedBy = "Shreya Vats",
                SubmittedByEmail = "shreyavats@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Digital",
                Frequency = "Monthly",
                TimeBeforeHrs = 20,
                TimeBeforeLabel = "20 hrs",
                TimeAfterHrs = 0.5,
                TimeAfterLabel = "30 min",
                Desc = "Self-service microsite builder for campaign teams using standardized brand templates.",
                IdealSolution = "Web portal to pick layout, fill copy, and export HTML package.",
                Benefits = "Eliminated manual coding for standard campaign pages.",
                AiTech = "Custom React Web App",
                AiComp = "High",
                AiTime = "5 Weeks",
                PickedBy = "Vikram Kumar",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "13 Oct 2025, 11:00 AM",
                Progress = 100,
                Deadline = "Nov 15, 2025",
                ProjectUrl = "https://microsite-builder.kpmg-internal.local",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2025, 10, 12, 9, 30, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2025, 11, 14, 15, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Vikram Kumar",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember>
                {
                    new() { Name = "Vikram Kumar", Share = 70 },
                    new() { Name = "Chandrasekar komahan", Share = 30 }
                }
            },
            new()
            {
                RequestCode = "FY25-002",
                Title = "Automated Weekly Ops Tracker",
                Category = "Power Automate",
                TechnologiesUsed = "Power Automate, Excel",
                Priority = "High",
                Status = "done",
                Hours = 208,
                DateLabel = "Nov 06, 2025",
                SubmittedBy = "Ganesh Lal Agrawalla",
                SubmittedByEmail = "ganeshlala@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Operations",
                Frequency = "Weekly",
                TimeBeforeHrs = 4,
                TimeBeforeLabel = "4 hrs",
                TimeAfterHrs = 0.1,
                TimeAfterLabel = "5 min",
                Desc = "Automatically consolidate weekly BU sheets and dispatch executive digest emails.",
                AiTech = "Power Automate (Cloud Flow)",
                AiComp = "Medium",
                AiTime = "2 Weeks",
                PickedBy = "Mohamed Iqbal Noorulla",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "07 Nov 2025, 10:15 AM",
                Progress = 100,
                Deadline = "Nov 25, 2025",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2025, 11, 6, 8, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2025, 11, 24, 16, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Mohamed Iqbal Noorulla",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Mohamed Iqbal Noorulla", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-003",
                Title = "Banner Resize Generator",
                Category = "React",
                TechnologiesUsed = "React",
                Priority = "Medium",
                Status = "done",
                Hours = 156,
                DateLabel = "Dec 04, 2025",
                SubmittedBy = "Sivani Singh",
                SubmittedByEmail = "sivanisingh1@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Design",
                Frequency = "Weekly",
                TimeBeforeHrs = 3,
                TimeBeforeLabel = "3 hrs",
                TimeAfterHrs = 0.25,
                TimeAfterLabel = "15 min",
                Desc = "Export 12 social & banner resolutions in one click from master brand artwork.",
                AiTech = "Custom React Web App",
                AiComp = "Medium",
                AiTime = "3 Weeks",
                PickedBy = "Shantanu Rana",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "05 Dec 2025, 09:45 AM",
                Progress = 100,
                Deadline = "Dec 22, 2025",
                ProjectUrl = "https://banner-studio.kpmg-internal.local",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2025, 12, 4, 10, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2025, 12, 21, 14, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Shantanu Rana",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Shantanu Rana", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-004",
                Title = "Newsletter Email Generator",
                Category = "React",
                TechnologiesUsed = "React",
                Priority = "High",
                Status = "done",
                Hours = 130,
                DateLabel = "Jan 14, 2026",
                SubmittedBy = "Revathi Shanmugam",
                SubmittedByEmail = "rshanmugam1@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Digital",
                Frequency = "Weekly",
                TimeBeforeHrs = 2.5,
                TimeBeforeLabel = "2.5 hrs",
                TimeAfterHrs = 0.2,
                TimeAfterLabel = "12 min",
                Desc = "Drag-and-drop block tool generating clean responsive HTML newsletter code.",
                AiTech = "Custom React Web App",
                AiComp = "Medium",
                AiTime = "3 Weeks",
                PickedBy = "Sukhvinder Singh",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "15 Jan 2026, 11:20 AM",
                Progress = 100,
                Deadline = "Feb 05, 2026",
                ProjectUrl = "https://email-gen.kpmg-internal.local",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 1, 14, 9, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 2, 4, 17, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Sukhvinder Singh",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember>
                {
                    new() { Name = "Sukhvinder Singh", Share = 60 },
                    new() { Name = "Yuwaraj Bahadur", Share = 40 }
                }
            },
            new()
            {
                RequestCode = "FY25-005",
                Title = "Invoice OCR & ERP Sync",
                Category = "Power Automate",
                TechnologiesUsed = "Power Automate, AI Builder",
                Priority = "Critical",
                Status = "done",
                Hours = 250,
                DateLabel = "Feb 10, 2026",
                SubmittedBy = "Ajas Ahamed N",
                SubmittedByEmail = "najasahamed@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Operations",
                Frequency = "Daily",
                TimeBeforeHrs = 1,
                TimeBeforeLabel = "1 hr",
                TimeAfterHrs = 0.05,
                TimeAfterLabel = "3 min",
                Desc = "Extract PDF vendor invoice fields and log entries automatically.",
                AiTech = "Power Automate + AI Builder",
                AiComp = "High",
                AiTime = "4 Weeks",
                PickedBy = "Kiran Kumar",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "11 Feb 2026, 02:15 PM",
                Progress = 100,
                Deadline = "Mar 10, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 2, 10, 7, 30, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 3, 9, 13, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Kiran Kumar",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Kiran Kumar", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-006",
                Title = "PPT Brand Compliance Checker",
                Category = "VBA / Office",
                TechnologiesUsed = "PPT, Copilot",
                Priority = "High",
                Status = "done",
                Hours = 180,
                DateLabel = "Mar 09, 2026",
                SubmittedBy = "Prateek Singh",
                SubmittedByEmail = "prateeksingh4@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Artworking",
                Frequency = "Monthly",
                TimeBeforeHrs = 15,
                TimeBeforeLabel = "15 hrs",
                TimeAfterHrs = 1,
                TimeAfterLabel = "1 hr",
                Desc = "Scan slide decks for typography, palette, and logo margin compliance before client delivery.",
                AiTech = "PowerPoint Add-in",
                AiComp = "High",
                AiTime = "3 Weeks",
                PickedBy = "Vijayakumar Rathinavel",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "10 Mar 2026, 10:40 AM",
                Progress = 100,
                Deadline = "Mar 30, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 3, 9, 9, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 3, 29, 16, 30, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Vijayakumar Rathinavel",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Vijayakumar Rathinavel", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-007",
                Title = "Umbraco CMS Component Library",
                Category = "Custom Web App",
                TechnologiesUsed = ".NetCore, Azure",
                Priority = "High",
                Status = "done",
                Hours = 144,
                DateLabel = "Apr 07, 2026",
                SubmittedBy = "Machender Nath",
                SubmittedByEmail = "machendernath@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "E-Comms",
                Frequency = "Monthly",
                TimeBeforeHrs = 12,
                TimeBeforeLabel = "12 hrs",
                TimeAfterHrs = 1,
                TimeAfterLabel = "1 hr",
                Desc = "Reusable section blocks for faster E-Comms client portal turnarounds.",
                AiTech = ".NetCore + Azure",
                AiComp = "High",
                AiTime = "4 Weeks",
                PickedBy = "Daljit Kaur",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "08 Apr 2026, 11:00 AM",
                Progress = 100,
                Deadline = "Apr 30, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 4, 7, 10, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 4, 28, 17, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Daljit Kaur",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Daljit Kaur", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-008",
                Title = "Timesheet Reminder Flow",
                Category = "Power Automate",
                TechnologiesUsed = "Power Automate",
                Priority = "Medium",
                Status = "done",
                Hours = 104,
                DateLabel = "May 11, 2026",
                SubmittedBy = "Dinakaran V",
                SubmittedByEmail = "dinakaranv@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Artworking",
                Frequency = "Weekly",
                TimeBeforeHrs = 2,
                TimeBeforeLabel = "2 hrs",
                TimeAfterHrs = 0,
                TimeAfterLabel = "0 min",
                Desc = "Automated Teams & Outlook reminder flow every Friday 3 PM.",
                AiTech = "Power Automate (Cloud Flow)",
                AiComp = "Low",
                AiTime = "1 Week",
                PickedBy = "Nithya B R",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "12 May 2026, 09:30 AM",
                Progress = 100,
                Deadline = "May 22, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 5, 11, 8, 30, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 5, 21, 15, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Nithya B R",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Nithya B R", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-009",
                Title = "Client Photobook PDF Exporter",
                Category = "Custom Web App",
                TechnologiesUsed = "React, Word",
                Priority = "Medium",
                Status = "done",
                Hours = 120,
                DateLabel = "Jun 15, 2026",
                SubmittedBy = "Avinash Deepak",
                SubmittedByEmail = "avinashdeepak@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Design",
                Frequency = "Monthly",
                TimeBeforeHrs = 10,
                TimeBeforeLabel = "10 hrs",
                TimeAfterHrs = 0.5,
                TimeAfterLabel = "30 min",
                Desc = "Compile team bios and headshots into branded KPMG photobook PDFs automatically.",
                AiTech = "Custom React Web App",
                AiComp = "Medium",
                AiTime = "3 Weeks",
                PickedBy = "Rashmita Nayak",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "16 Jun 2026, 10:15 AM",
                Progress = 100,
                Deadline = "Jul 05, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 6, 15, 9, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 7, 3, 14, 30, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Rashmita Nayak",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Rashmita Nayak", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-010",
                Title = "UK Distribution List Sync Tool",
                Category = "Power Automate",
                TechnologiesUsed = "Power Automate, SQL",
                Priority = "High",
                Status = "done",
                Hours = 156,
                DateLabel = "Jul 08, 2026",
                SubmittedBy = "Muralikrishnan Narayanasamy",
                SubmittedByEmail = "muralikrishnan@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "CREATE: Resourcing",
                Frequency = "Weekly",
                TimeBeforeHrs = 3,
                TimeBeforeLabel = "3 hrs",
                TimeAfterHrs = 0.1,
                TimeAfterLabel = "5 min",
                Desc = "Sync joiners and leavers across India and UK distribution lists automatically.",
                AiTech = "Power Automate + SQL",
                AiComp = "Medium",
                AiTime = "2 Weeks",
                PickedBy = "Vikram Kumar",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "09 Jul 2026, 11:00 AM",
                Progress = 100,
                Deadline = "Jul 25, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 7, 8, 9, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 7, 24, 16, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Vikram Kumar",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember>
                {
                    new() { Name = "Vikram Kumar", Share = 50 },
                    new() { Name = "Sukhvinder Singh", Share = 50 }
                }
            },
            new()
            {
                RequestCode = "FY25-011",
                Title = "Asset Inventory Reconciliation",
                Category = "Power Apps",
                TechnologiesUsed = "Power Apps, SharePoint",
                Priority = "Medium",
                Status = "done",
                Hours = 96,
                DateLabel = "Aug 12, 2026",
                SubmittedBy = "Ninu Francis",
                SubmittedByEmail = "ninufrancis@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "Operations",
                Frequency = "Monthly",
                TimeBeforeHrs = 8,
                TimeBeforeLabel = "8 hrs",
                TimeAfterHrs = 0.5,
                TimeAfterLabel = "30 min",
                Desc = "Reconcile laptop & pooled WVD device status against IT asset SharePoint inventory.",
                AiTech = "Power Apps + SharePoint",
                AiComp = "Medium",
                AiTime = "2 Weeks",
                PickedBy = "Yuwaraj Bahadur",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "13 Aug 2026, 10:00 AM",
                Progress = 100,
                Deadline = "Aug 29, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 8, 12, 9, 0, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 8, 28, 15, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Yuwaraj Bahadur",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Yuwaraj Bahadur", Share = 100 } }
            },
            new()
            {
                RequestCode = "FY25-012",
                Title = "Year-End Utilization Dashboard",
                Category = "Power BI",
                TechnologiesUsed = "Power BI, Excel",
                Priority = "High",
                Status = "done",
                Hours = 120,
                DateLabel = "Sep 04, 2026",
                SubmittedBy = "Muhammed Hidayathulla",
                SubmittedByEmail = "mhidayathulla@kpmg.com",
                ManagerName = "Ses Priye",
                ManagerEmail = "sespriye@kpmg.com",
                Dept = "CREATE: Resourcing",
                Frequency = "Monthly",
                TimeBeforeHrs = 10,
                TimeBeforeLabel = "10 hrs",
                TimeAfterHrs = 0.25,
                TimeAfterLabel = "15 min",
                Desc = "Automated FY closing dashboard aggregating BU utilization & queue turnaround metrics.",
                AiTech = "Power BI Dashboard",
                AiComp = "Medium",
                AiTime = "2 Weeks",
                PickedBy = "Mohamed Iqbal Noorulla",
                IsApproved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "05 Sep 2026, 10:30 AM",
                Progress = 100,
                Deadline = "Sep 25, 2026",
                FinancialYear = fy,
                SubmittedAt = new DateTime(2026, 9, 4, 8, 30, 0, DateTimeKind.Utc),
                LastUpdatedAt = new DateTime(2026, 9, 24, 17, 0, 0, DateTimeKind.Utc),
                LastUpdatedBy = "Mohamed Iqbal Noorulla",
                LastActivitySummary = "Completed & Deployed (100%)",
                Team = new List<RequestTeamMember> { new() { Name = "Mohamed Iqbal Noorulla", Share = 100 } }
            }
        };

        db.Requests.AddRange(archivedRequests);

        var archivedIdeas = new List<Idea>
        {
            new()
            {
                Title = "Microsite Self-Service Kit",
                Desc = "Standard React microsite generator to eliminate repetitive landing page builds.",
                Author = "Vikram Kumar",
                AuthorEmail = "vikramkumar4@kpmg.com",
                ManagerName = "Ses Priye",
                Votes = 38,
                Tag = "App",
                Approved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "08 Oct 2025, 11:00 AM",
                Deployed = true,
                Pts = 100,
                LinkedRequestCode = "FY25-001",
                FinancialYear = fy,
                CreatedAt = new DateTime(2025, 10, 5, 10, 0, 0, DateTimeKind.Utc)
            },
            new()
            {
                Title = "Teams Friday Timesheet Nudge",
                Desc = "Scheduled Power Automate Teams message reminding staff before weekend lock.",
                Author = "Dinakaran V",
                AuthorEmail = "dinakaranv@kpmg.com",
                ManagerName = "Ses Priye",
                Votes = 29,
                Tag = "Flow",
                Approved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "02 May 2026, 09:30 AM",
                Deployed = true,
                Pts = 100,
                LinkedRequestCode = "FY25-008",
                FinancialYear = fy,
                CreatedAt = new DateTime(2026, 4, 29, 10, 0, 0, DateTimeKind.Utc)
            },
            new()
            {
                Title = "Copilot Brand Tone Reviewer",
                Desc = "AI prompt template checking proposal copy against KPMG UK style guidelines.",
                Author = "Shantanu Rana",
                AuthorEmail = "shantanurana@kpmg.com",
                ManagerName = "Ses Priye",
                Votes = 24,
                Tag = "AI/ML",
                Approved = true,
                ApprovedBy = "Ses Priye",
                ApprovedAt = "18 Jul 2026, 03:00 PM",
                Deployed = false,
                Pts = 50,
                FinancialYear = fy,
                CreatedAt = new DateTime(2026, 7, 15, 11, 0, 0, DateTimeKind.Utc)
            }
        };

        db.Ideas.AddRange(archivedIdeas);

        var archivedTxs = new List<PointTransaction>
        {
            new() { UserName = "Vikram Kumar", Points = 50, Category = "Idea Accepted", ReferenceCode = "IDEA-FY25-1", Title = "Microsite Self-Service Kit", Reason = "Idea accepted by Ses Priye (+50 pts)", AwardedBy = "Ses Priye", FinancialYear = fy, CreatedAt = new DateTime(2025, 10, 8, 11, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Vikram Kumar", Points = 2030, Category = "Completed Build", ReferenceCode = "FY25-001", Title = "Microsite Builder Portal", Reason = "Completed FY25-001 (70% team share · High complexity)", AwardedBy = "Vikram Kumar", FinancialYear = fy, CreatedAt = new DateTime(2025, 11, 14, 15, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Chandrasekar komahan", Points = 870, Category = "Completed Build", ReferenceCode = "FY25-001", Title = "Microsite Builder Portal", Reason = "Completed FY25-001 (30% team share · High complexity)", AwardedBy = "Vikram Kumar", FinancialYear = fy, CreatedAt = new DateTime(2025, 11, 14, 15, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Shreya Vats", Points = 50, Category = "Deployment Bonus", ReferenceCode = "FY25-001", Title = "Microsite Builder Portal", Reason = "Submitted automation FY25-001 deployed (+50 bonus pts)", AwardedBy = "Vikram Kumar", FinancialYear = fy, CreatedAt = new DateTime(2025, 11, 14, 15, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Mohamed Iqbal Noorulla", Points = 2330, Category = "Completed Build", ReferenceCode = "FY25-002", Title = "Automated Weekly Ops Tracker", Reason = "Completed FY25-002 (100% build · Medium complexity)", AwardedBy = "Mohamed Iqbal Noorulla", FinancialYear = fy, CreatedAt = new DateTime(2025, 11, 24, 16, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Shantanu Rana", Points = 1810, Category = "Completed Build", ReferenceCode = "FY25-003", Title = "Banner Resize Generator", Reason = "Completed FY25-003 (100% build · Medium complexity)", AwardedBy = "Shantanu Rana", FinancialYear = fy, CreatedAt = new DateTime(2025, 12, 21, 14, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Sukhvinder Singh", Points = 930, Category = "Completed Build", ReferenceCode = "FY25-004", Title = "Newsletter Email Generator", Reason = "Completed FY25-004 (60% team share · Medium complexity)", AwardedBy = "Sukhvinder Singh", FinancialYear = fy, CreatedAt = new DateTime(2026, 2, 4, 17, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Yuwaraj Bahadur", Points = 620, Category = "Completed Build", ReferenceCode = "FY25-004", Title = "Newsletter Email Generator", Reason = "Completed FY25-004 (40% team share · Medium complexity)", AwardedBy = "Sukhvinder Singh", FinancialYear = fy, CreatedAt = new DateTime(2026, 2, 4, 17, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Kiran Kumar", Points = 3000, Category = "Completed Build", ReferenceCode = "FY25-005", Title = "Invoice OCR & ERP Sync", Reason = "Completed FY25-005 (100% build · High complexity)", AwardedBy = "Kiran Kumar", FinancialYear = fy, CreatedAt = new DateTime(2026, 3, 9, 13, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Vijayakumar Rathinavel", Points = 2300, Category = "Completed Build", ReferenceCode = "FY25-006", Title = "PPT Brand Compliance Checker", Reason = "Completed FY25-006 (100% build · High complexity)", AwardedBy = "Vijayakumar Rathinavel", FinancialYear = fy, CreatedAt = new DateTime(2026, 3, 29, 16, 30, 0, DateTimeKind.Utc) },
            new() { UserName = "Daljit Kaur", Points = 1940, Category = "Completed Build", ReferenceCode = "FY25-007", Title = "Umbraco CMS Component Library", Reason = "Completed FY25-007 (100% build · High complexity)", AwardedBy = "Daljit Kaur", FinancialYear = fy, CreatedAt = new DateTime(2026, 4, 28, 17, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Dinakaran V", Points = 50, Category = "Idea Accepted", ReferenceCode = "IDEA-FY25-2", Title = "Teams Friday Timesheet Nudge", Reason = "Idea accepted by Ses Priye (+50 pts)", AwardedBy = "Ses Priye", FinancialYear = fy, CreatedAt = new DateTime(2026, 5, 2, 9, 30, 0, DateTimeKind.Utc) },
            new() { UserName = "Dinakaran V", Points = 50, Category = "Deployment Bonus", ReferenceCode = "FY25-008", Title = "Timesheet Reminder Flow", Reason = "Submitted automation FY25-008 deployed (+50 bonus pts)", AwardedBy = "Nithya B R", FinancialYear = fy, CreatedAt = new DateTime(2026, 5, 21, 15, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Nithya B R", Points = 1140, Category = "Completed Build", ReferenceCode = "FY25-008", Title = "Timesheet Reminder Flow", Reason = "Completed FY25-008 (100% build · Low complexity)", AwardedBy = "Nithya B R", FinancialYear = fy, CreatedAt = new DateTime(2026, 5, 21, 15, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Rashmita Nayak", Points = 1450, Category = "Completed Build", ReferenceCode = "FY25-009", Title = "Client Photobook PDF Exporter", Reason = "Completed FY25-009 (100% build · Medium complexity)", AwardedBy = "Rashmita Nayak", FinancialYear = fy, CreatedAt = new DateTime(2026, 7, 3, 14, 30, 0, DateTimeKind.Utc) },
            new() { UserName = "Shantanu Rana", Points = 50, Category = "Idea Accepted", ReferenceCode = "IDEA-FY25-3", Title = "Copilot Brand Tone Reviewer", Reason = "Idea accepted by Ses Priye (+50 pts)", AwardedBy = "Ses Priye", FinancialYear = fy, CreatedAt = new DateTime(2026, 7, 18, 15, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Vikram Kumar", Points = 905, Category = "Completed Build", ReferenceCode = "FY25-010", Title = "UK Distribution List Sync Tool", Reason = "Completed FY25-010 (50% team share · Medium complexity)", AwardedBy = "Vikram Kumar", FinancialYear = fy, CreatedAt = new DateTime(2026, 7, 24, 16, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Sukhvinder Singh", Points = 905, Category = "Completed Build", ReferenceCode = "FY25-010", Title = "UK Distribution List Sync Tool", Reason = "Completed FY25-010 (50% team share · Medium complexity)", AwardedBy = "Vikram Kumar", FinancialYear = fy, CreatedAt = new DateTime(2026, 7, 24, 16, 0, 0, DateTimeKind.Utc) },

            new() { UserName = "Yuwaraj Bahadur", Points = 1210, Category = "Completed Build", ReferenceCode = "FY25-011", Title = "Asset Inventory Reconciliation", Reason = "Completed FY25-011 (100% build · Medium complexity)", AwardedBy = "Yuwaraj Bahadur", FinancialYear = fy, CreatedAt = new DateTime(2026, 8, 28, 15, 0, 0, DateTimeKind.Utc) },
            new() { UserName = "Mohamed Iqbal Noorulla", Points = 1450, Category = "Completed Build", ReferenceCode = "FY25-012", Title = "Year-End Utilization Dashboard", Reason = "Completed FY25-012 (100% build · Medium complexity)", AwardedBy = "Mohamed Iqbal Noorulla", FinancialYear = fy, CreatedAt = new DateTime(2026, 9, 24, 17, 0, 0, DateTimeKind.Utc) }
        };

        db.PointTransactions.AddRange(archivedTxs);
        db.SaveChanges();
    }

    private static void EnsureColumnExists(AppDbContext db, string table, string column, string columnDef)
    {
        var conn = db.Database.GetDbConnection();
        var shouldClose = conn.State != System.Data.ConnectionState.Open;
        if (shouldClose) conn.Open();
        try
        {
            using var checkCmd = conn.CreateCommand();
            checkCmd.CommandText = $"PRAGMA table_info(\"{table}\");";
            using var reader = checkCmd.ExecuteReader();
            var exists = false;
            while (reader.Read())
            {
                if (string.Equals(reader["name"]?.ToString(), column, StringComparison.OrdinalIgnoreCase))
                {
                    exists = true;
                    break;
                }
            }
            if (!exists)
            {
                using var alterCmd = conn.CreateCommand();
                alterCmd.CommandText = $"ALTER TABLE \"{table}\" ADD COLUMN \"{column}\" {columnDef};";
                alterCmd.ExecuteNonQuery();
            }
        }
        finally
        {
            if (shouldClose) conn.Close();
        }
    }

    private static void EnsureIdeaVotesTableExists(AppDbContext db)
    {
        var conn = db.Database.GetDbConnection();
        var shouldClose = conn.State != System.Data.ConnectionState.Open;
        if (shouldClose) conn.Open();
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS ""IdeaVotes"" (
                    ""Id"" INTEGER NOT NULL CONSTRAINT ""PK_IdeaVotes"" PRIMARY KEY AUTOINCREMENT,
                    ""IdeaId"" INTEGER NOT NULL,
                    ""VoterIdentifier"" TEXT NOT NULL,
                    ""VotedAt"" TEXT NOT NULL,
                    CONSTRAINT ""FK_IdeaVotes_Ideas_IdeaId"" FOREIGN KEY (""IdeaId"") REFERENCES ""Ideas"" (""Id"") ON DELETE CASCADE
                );
                CREATE UNIQUE INDEX IF NOT EXISTS ""IX_IdeaVotes_IdeaId_VoterIdentifier"" ON ""IdeaVotes"" (""IdeaId"", ""VoterIdentifier"");";
            cmd.ExecuteNonQuery();
        }
        finally
        {
            if (shouldClose) conn.Close();
        }
    }

    private static void EnsurePointTransactionsTableExists(AppDbContext db)
    {
        var conn = db.Database.GetDbConnection();
        var shouldClose = conn.State != System.Data.ConnectionState.Open;
        if (shouldClose) conn.Open();
        try
        {
            using var cmd = conn.CreateCommand();
            cmd.CommandText = @"
                CREATE TABLE IF NOT EXISTS ""PointTransactions"" (
                    ""Id"" INTEGER NOT NULL CONSTRAINT ""PK_PointTransactions"" PRIMARY KEY AUTOINCREMENT,
                    ""UserName"" TEXT NOT NULL,
                    ""Points"" INTEGER NOT NULL,
                    ""Category"" TEXT NOT NULL,
                    ""ReferenceCode"" TEXT NOT NULL,
                    ""Title"" TEXT NOT NULL,
                    ""Reason"" TEXT NOT NULL,
                    ""AwardedBy"" TEXT NULL,
                    ""CreatedAt"" TEXT NOT NULL,
                    ""FinancialYear"" TEXT NOT NULL DEFAULT ''
                );
                CREATE INDEX IF NOT EXISTS ""IX_PointTransactions_UserName"" ON ""PointTransactions"" (""UserName"");";
            cmd.ExecuteNonQuery();
        }
        finally
        {
            if (shouldClose) conn.Close();
        }
    }
}
