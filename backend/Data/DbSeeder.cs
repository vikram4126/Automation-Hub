using AutomationHub.Api.Models;

namespace AutomationHub.Api.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext db)
    {
        db.Database.EnsureCreated();

        if (!db.UserStats.Any())
        {
            db.UserStats.AddRange(
                new UserStat { Name = "Vikram", Role = "Developer", Points = 4500, Apps = 12, Flows = 34, HrsSaved = 850, Title = "Automation Hero" },
                new UserStat { Name = "Yuvraj", Role = "Developer", Points = 3800, Apps = 8, Flows = 22, HrsSaved = 620, Title = "Cloud Code Master" },
                new UserStat { Name = "Shantanu", Role = "Developer", Points = 3200, Apps = 5, Flows = 40, HrsSaved = 590, Title = "React Expert" },
                new UserStat { Name = "Sukhvinder", Role = "Developer", Points = 2900, Apps = 6, Flows = 15, HrsSaved = 480, Title = "Vue.js Specialist" },
                new UserStat { Name = "Kiran", Role = "Developer", Points = 2100, Apps = 2, Flows = 18, HrsSaved = 320, Title = "Rising Star" },
                new UserStat { Name = "Rahul Sharma", Role = "Employee", Points = 450, Apps = 0, Flows = 0, HrsSaved = 45, Title = "Innovator" },
                new UserStat { Name = "Aditi", Role = "Developer", Points = 1850, Apps = 4, Flows = 11, HrsSaved = 400, Title = "Rising Star" },
                new UserStat { Name = "Anjali (UI)", Role = "Developer", Points = 1500, Apps = 5, Flows = 6, HrsSaved = 210, Title = "Rising Star" }
            );
        }

        if (!db.Ideas.Any())
        {
            var idea1 = new Idea
            {
                Title = "AI Chatbot for IT Helpdesk",
                Desc = "A Copilot bot in Teams that answers basic IT questions and resets passwords automatically.",
                Author = "Vikram",
                Votes = 45,
                Tag = "AI/ML",
                Approved = true,
                ApprovedAt = "14 Jul 2026, 10:30 AM",
                Deployed = false,
                Pts = 60,
                CommentsList = new List<IdeaComment>
                {
                    new() { Author = "System Admin", Text = "This is a great idea. We could really use this in the HR department!", CreatedLabel = "2 hours ago" },
                    new() { Author = "Yuvraj", Text = "Can integrate with Azure AD self-service password reset.", CreatedLabel = "1 hour ago" }
                }
            };

            var idea2 = new Idea
            {
                Title = "Expense Claim OCR",
                Desc = "Scan receipts and automatically fill the expense SharePoint list using AI Builder.",
                Author = "Sukhvinder",
                Votes = 32,
                Tag = "OCR",
                Approved = true,
                ApprovedAt = "10 Jun 2026, 09:15 AM",
                Deployed = true,
                Pts = 110,
                CommentsList = new List<IdeaComment>
                {
                    new() { Author = "Finance Lead", Text = "Saved our AP team hours every week!", CreatedLabel = "3 days ago" }
                }
            };

            db.Ideas.AddRange(
                idea1,
                idea2,
                new Idea
                {
                    Title = "Automated Birthday Greetings",
                    Desc = "Power Automate flow to send personalized emails on employee birthdays.",
                    Author = "Yuvraj",
                    Votes = 15,
                    Tag = "Flow",
                    Approved = false,
                    Deployed = false,
                    Pts = 10
                },
                new Idea
                {
                    Title = "Auto Leave Approval Workflow",
                    Desc = "Automate leave request approvals via Power Automate with manager notification emails.",
                    Author = "Kiran",
                    Votes = 10,
                    Tag = "Flow",
                    Approved = false,
                    Deployed = false,
                    Pts = 10
                },
                new Idea
                {
                    Title = "Invoice Processing Bot",
                    Desc = "Read invoices from email and upload data to ERP system.",
                    Author = "Vikram",
                    Votes = 22,
                    Tag = "RPA",
                    Approved = true,
                    ApprovedAt = "12 Jul 2026, 04:20 PM",
                    Deployed = false,
                    Pts = 60
                },
                new Idea
                {
                    Title = "New Hire Onboarding App",
                    Desc = "PowerApp for new hires to request equipment and access.",
                    Author = "Shantanu",
                    Votes = 8,
                    Tag = "App",
                    Approved = false,
                    Deployed = false,
                    Pts = 10
                }
            );
        }

        if (!db.Requests.Any())
        {
            db.Requests.AddRange(
                new AutomationRequest
                {
                    RequestCode = "REQ-022",
                    Title = "Microsite Builder with React",
                    Category = "React",
                    Priority = "High",
                    Status = "done",
                    Hours = 300,
                    DateLabel = "Oct 05",
                    SubmittedBy = "Amit Kumar",
                    Desc = "We need a tool to quickly generate microsites for marketing campaigns using standard templates.",
                    Dept = "Marketing",
                    Frequency = "Monthly",
                    TimeBeforeHrs = 8,
                    TimeBeforeLabel = "8 hrs",
                    TimeAfterHrs = 0.5,
                    TimeAfterLabel = "30 min",
                    IdealSolution = "A web tool where we fill a form and microsite auto-generates.",
                    Benefits = "Save 7.5 hrs/month, reduce dependency on agency.",
                    Attachments = 1,
                    AiTech = "Custom React Web App",
                    AiComp = "Very High",
                    AiTime = "6+ Weeks",
                    PickedBy = "Vikram (Dev)",
                    IsApproved = true,
                    ApprovedAt = "05 Oct 2026, 10:00 AM",
                    Progress = 100,
                    Deadline = "Oct 30, 2026",
                    TechnologiesUsed = "React",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Vikram (Dev)", Share = 70 },
                        new() { Name = "Anjali (UI)", Share = 30 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-023",
                    Title = "Banner Creator with React",
                    Category = "React",
                    Priority = "Medium",
                    Status = "done",
                    Hours = 150,
                    DateLabel = "Oct 10",
                    SubmittedBy = "Neha Gupta",
                    Desc = "Automate the generation of standard size web banners from uploaded images and text.",
                    Dept = "Design",
                    Frequency = "Weekly",
                    TimeBeforeHrs = 3,
                    TimeBeforeLabel = "3 hrs",
                    TimeAfterHrs = 0.25,
                    TimeAfterLabel = "15 min",
                    IdealSolution = "Upload image + type text → system exports all banner sizes automatically.",
                    Benefits = "Save 2.5 hrs/week, consistent brand output.",
                    Attachments = 2,
                    AiTech = "Custom React Web App",
                    AiComp = "Medium",
                    AiTime = "3 Weeks",
                    PickedBy = "Shantanu",
                    IsApproved = true,
                    ApprovedAt = "10 Oct 2026, 09:30 AM",
                    Progress = 100,
                    Deadline = "Oct 28, 2026",
                    TechnologiesUsed = "React",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Shantanu", Share = 100 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-024",
                    Title = "Email Generator with Vue.js",
                    Category = "Vue.js",
                    Priority = "High",
                    Status = "dev",
                    Hours = 120,
                    DateLabel = "Oct 12",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "Internal tool to generate standard HTML email templates for newsletters.",
                    Dept = "Communications",
                    Frequency = "Weekly",
                    TimeBeforeHrs = 2,
                    TimeBeforeLabel = "2 hrs",
                    TimeAfterHrs = 0.33,
                    TimeAfterLabel = "20 min",
                    IdealSolution = "A form-based editor that outputs ready-to-send HTML email code.",
                    Benefits = "Reduce errors, save 1.5 hrs per campaign.",
                    Attachments = 0,
                    AiTech = "Vue.js Application",
                    AiComp = "Medium",
                    AiTime = "2 Weeks",
                    PickedBy = "Sukhvinder",
                    IsApproved = true,
                    Progress = 65,
                    Deadline = "Nov 15, 2026",
                    TechnologiesUsed = "Vue.js",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Sukhvinder", Share = 60 },
                        new() { Name = "Rohan (QA)", Share = 40 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-025",
                    Title = "QC Automate with Cloud Code",
                    Category = "Cloud Code",
                    Priority = "Critical",
                    Status = "test",
                    Hours = 250,
                    DateLabel = "Oct 15",
                    SubmittedBy = "Amit Kumar",
                    Desc = "Automate quality control checks for our deployments using cloud scripts.",
                    Dept = "IT",
                    Frequency = "Daily",
                    TimeBeforeHrs = 2,
                    TimeBeforeLabel = "2 hrs",
                    TimeAfterHrs = 0.08,
                    TimeAfterLabel = "5 min",
                    IdealSolution = "A scheduled cloud script that runs QC checks and emails a pass/fail report.",
                    Benefits = "Prevent human error, save 1.9 hrs/day across team.",
                    Attachments = 1,
                    AiTech = "Azure Functions / Cloud Code",
                    AiComp = "High",
                    AiTime = "4 Weeks",
                    PickedBy = "Yuvraj",
                    IsApproved = true,
                    Progress = 85,
                    Deadline = "Nov 05, 2026",
                    TechnologiesUsed = "Cloud Code",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Yuvraj", Share = 100 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-026",
                    Title = "Onboarding App with PowerApp",
                    Category = "PowerApps/Automate",
                    Priority = "High",
                    Status = "open",
                    Hours = 180,
                    DateLabel = "Oct 18",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "I need a data entry form for employee onboarding so HR can stop using manual Excel files.",
                    Dept = "HR",
                    Frequency = "Ad-hoc",
                    TimeBeforeHrs = 3,
                    TimeBeforeLabel = "3 hrs",
                    TimeAfterLabel = "30 min",
                    IdealSolution = "A Power Apps form that auto-fills SharePoint and emails the manager.",
                    Benefits = "Eliminate manual errors, track onboarding status in real-time.",
                    Attachments = 1,
                    AiTech = "Power Apps (Canvas App)",
                    AiComp = "High",
                    AiTime = "4 Weeks",
                    IsPotentialDuplicate = true,
                    DuplicateOf = "REQ-023",
                    IsApproved = false
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-027",
                    Title = "Leave Request System",
                    Category = "Power Apps",
                    Priority = "Medium",
                    Status = "picked",
                    Hours = 80,
                    DateLabel = "Oct 20",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "A simple app for employees to submit leave requests and managers to approve them.",
                    Dept = "HR",
                    Frequency = "Ad-hoc",
                    TimeBeforeHrs = 1,
                    TimeBeforeLabel = "1 hr",
                    TimeAfterHrs = 0.08,
                    TimeAfterLabel = "5 min",
                    IdealSolution = "A mobile-friendly Power App with approval workflow.",
                    Benefits = "Paperless approvals, real-time leave balance visibility.",
                    Attachments = 0,
                    AiTech = "Power Automate + SharePoint",
                    AiComp = "Low",
                    AiTime = "1 Week",
                    PickedBy = "Vikram (Dev)",
                    IsApproved = true,
                    Progress = 20,
                    Deadline = "Nov 20, 2026",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Vikram (Dev)", Share = 100 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-028",
                    Title = "Automated Excel Reports",
                    Category = "Power Automate",
                    Priority = "High",
                    Status = "open",
                    Hours = 208,
                    DateLabel = "Oct 22",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "We spend hours manually merging 5 different Excel files for the weekly sales report. Need this automated.",
                    Dept = "Finance",
                    Frequency = "Weekly",
                    TimeBeforeHrs = 4,
                    TimeBeforeLabel = "4 hrs",
                    TimeAfterLabel = "0 min",
                    IdealSolution = "A Flow that auto-merges files every Monday morning and emails the report.",
                    Benefits = "Save full 4 hrs/week, zero manual errors in finance reports.",
                    Attachments = 3,
                    AiTech = "Power Automate (Cloud Flow)",
                    AiComp = "Low",
                    AiTime = "1 Week",
                    IsApproved = true,
                    ApprovedAt = "22 Oct 2026, 11:30 AM"
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-029",
                    Title = "PPT Presentation Generator",
                    Category = "Cloud Code",
                    Priority = "Medium",
                    Status = "picked",
                    Hours = 60,
                    DateLabel = "Oct 24",
                    SubmittedBy = "Amit Kumar",
                    Desc = "Need a script to automatically generate standard PowerPoint slide decks from SharePoint lists for the monthly review.",
                    Dept = "Operations",
                    Frequency = "Monthly",
                    TimeBeforeHrs = 3,
                    TimeBeforeLabel = "3 hrs",
                    TimeAfterLabel = "10 min",
                    IdealSolution = "A Python script triggered monthly that reads SharePoint and generates PPT.",
                    Benefits = "Consistent slide format, save 3 hrs/month for all PMs.",
                    Attachments = 1,
                    AiTech = "Power Automate + Python",
                    AiComp = "Medium",
                    AiTime = "2 Weeks",
                    PickedBy = "Rohan (QA)",
                    IsApproved = true,
                    Progress = 35,
                    Deadline = "Nov 25, 2026",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Rohan (QA)", Share = 100 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-030",
                    Title = "Invoice Data Extraction",
                    Category = "AI Builder",
                    Priority = "Critical",
                    Status = "test",
                    Hours = 400,
                    DateLabel = "Oct 25",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "Extract data from PDF invoices and automatically push it into our ERP system to avoid manual data entry.",
                    Dept = "Finance",
                    Frequency = "Daily",
                    TimeBeforeHrs = 4,
                    TimeBeforeLabel = "4 hrs",
                    TimeAfterLabel = "5 min",
                    IdealSolution = "AI Builder reads PDF, extracts key fields, pushes to ERP automatically.",
                    Benefits = "Eliminate 4 hrs/day of manual data entry, near-zero errors.",
                    Attachments = 2,
                    AiTech = "Power Automate + AI Builder",
                    AiComp = "High",
                    AiTime = "3 Weeks",
                    PickedBy = "Aditi",
                    IsApproved = true,
                    Progress = 90,
                    Deadline = "Nov 08, 2026",
                    TechnologiesUsed = "Power Automate, AI Builder",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Aditi", Share = 100 }
                    }
                },
                new AutomationRequest
                {
                    RequestCode = "REQ-018",
                    Title = "Email Attachment Extraction",
                    Category = "Power Automate",
                    Priority = "High",
                    Status = "dev",
                    Hours = 540,
                    DateLabel = "Oct 14",
                    SubmittedBy = "Rahul Sharma",
                    Desc = "Build a Power Automate flow to extract attachments from a shared mailbox and save them to a designated SharePoint document library with specific naming conventions.",
                    Dept = "Finance",
                    Frequency = "Monthly",
                    TimeBeforeHrs = 5,
                    TimeBeforeLabel = "5 hrs",
                    TimeAfterLabel = "TBD",
                    IdealSolution = "Automated mailbox-to-SharePoint extraction flow.",
                    Benefits = "Save Time, Reduce Errors",
                    Attachments = 1,
                    AiTech = "Power Automate (Cloud Flow)",
                    AiComp = "Medium",
                    AiTime = "2 Weeks",
                    PickedBy = "Vikram (Dev)",
                    IsApproved = true,
                    Progress = 60,
                    Deadline = "Oct 25, 2026",
                    TechnologiesUsed = "Power Automate, SharePoint",
                    Team = new List<RequestTeamMember>
                    {
                        new() { Name = "Vikram (Dev)", Share = 100 }
                    }
                }
            );
        }

        if (!db.CopilotRules.Any())
        {
            db.CopilotRules.AddRange(
                new CopilotRule
                {
                    RuleName = "Leave & Onboarding Duplicate Check",
                    Keywords = "leave,onboarding",
                    RuleType = "DuplicateCheck",
                    ProjectName = "HR Leave & Onboarding System",
                    OriginalDeveloper = "Vikram",
                    OriginalRequestRef = "REQ-026",
                    SuggestedTech = "Power Apps (Canvas App)",
                    Complexity = "High",
                    Timeline = "4 Weeks",
                    Message = "Similar HR leave/onboarding solution already exists."
                },
                new CopilotRule
                {
                    RuleName = "Banner Creator Duplicate Check",
                    Keywords = "banner,creator",
                    RuleType = "DuplicateCheck",
                    ProjectName = "Banner Creator with React",
                    OriginalDeveloper = "Shantanu",
                    OriginalRequestRef = "REQ-023",
                    SuggestedTech = "Custom React Web App",
                    Complexity = "Medium",
                    Timeline = "3 Weeks",
                    Message = "Banner generation app already exists."
                },
                new CopilotRule
                {
                    RuleName = "Microsite Builder Duplicate Check",
                    Keywords = "microsite",
                    RuleType = "DuplicateCheck",
                    ProjectName = "Microsite Builder with React",
                    OriginalDeveloper = "Vikram",
                    OriginalRequestRef = "REQ-022",
                    SuggestedTech = "Custom React Web App",
                    Complexity = "Very High",
                    Timeline = "6+ Weeks",
                    Message = "Microsite Builder already exists."
                },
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
    }
}
