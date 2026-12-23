# Automation Hub — Beginner Power Apps + SharePoint + Power Automate Guide

> **Zero Prior Knowledge Assumed:** You do **not** need to know Power Apps, SharePoint, or Power Automate beforehand. Follow the 5 stages below step by step, and your live Power Apps version will match every screen in this React POC (`powerApp-version`).

---

## What Changed in This Power Apps Version (`powerApp-version`)
1. **No Login / No Password Screen:** Microsoft 365 signs every colleague in automatically using `User().Email`.
2. **No Points / No Leaderboard:** Pure project delivery, hours saved (`£38/hr`), and team collaboration tracking.
3. **2 Simple Forms:**
   - **Form 1:** Submit Automation Request (with duplicate keyword check).
   - **Form 2:** Share Automation Idea (with 1-click upvote).
4. **Ses-Only Approval & Team `% Split`:**
   - Only **Ses Priye** approves or declines requests/ideas.
   - Any colleague/developer can pick an approved request and nominate teammates who helped build it.
   - **Only Ses Priye** decides each teammate's **`%` work share** (must total `100%`) so developers don't argue over percentages.
5. **Easy Tracking & Reports:**
   - **Ses Priye:** One clean Control Center to see pending approvals, running projects, team workload, and pending `%` splits.
   - **Solomon (`Sol`), `Kumaran`, & Senior Leadership:** Executive Overview + Reports with Financial Year (`Oct–Sep`) charts and CSV export.

---

## Stage 1: Create the 3 SharePoint Lists (15 Minutes)

Open **Microsoft 365 -> SharePoint -> Your Team Site -> Site Contents -> + New -> List -> Blank List**.

### List 1: `App_Roles`
*(Controls who sees Approver buttons vs Executive Reports — replaces Login tables)*

| Column Name | Type | Values / Notes |
|---|---|---|
| `Title` | Single line of text | Person's Full Name (e.g. `Ses Priye`, `Solomon Sam`, `Kumaran Devarajan`) |
| `Email` | Single line of text | Exact M365 email (e.g. `sespriye@kpmg.com`) |
| `Department` | Single line of text | `PM & Resourcing`, `Digital`, `Brand`, `Management`, `Artworking` |
| `Designation` | Single line of text | `Assistant Manager`, `Manager`, `Associate Director`, etc. |
| `AppRole` | Choice | `Employee`, `Developer`, `Approver`, `Leadership` |

- Give **Ses Priye** `Approver`.
- Give **Solomon Sam**, **Kumaran Devarajan**, **Shantanu Rawat**, **Krishna Venkatrangan**, **Ritesh Chopra** `Leadership`.

---

### List 2: `Automation_Requests`
*(Stores every automation request, status, developer progress, Financial Year, and Ses-approved `% Split`)*

| Column Name | Type | Values / Notes |
|---|---|---|
| `Title` | Single line of text | Request Title |
| `RequestID` | Single line of text | e.g. `REQ-001` (auto-formatted on submit as `"REQ-" & Text(CountRows(...) + 1, "000")`) |
| `Description` | Multiple lines of text | Problem description |
| `Department` | Choice | `Operations`, `Digital`, `Artworking`, `Design`, `Brand`, `Automation`, `PM & Resourcing`, `Marketing` |
| `Priority` | Choice | `Low`, `Medium`, `High`, `Critical` |
| `Frequency` | Choice | `Daily`, `Weekly`, `Monthly`, `Ad-hoc` |
| `HoursBefore` | Number | Current manual hours per run |
| `HoursAfter` | Number | Hours after automation (default `0`) |
| `AnnualHoursSaved` | Number | `(HoursBefore - HoursAfter) * Multiplier` (`250` Daily, `52` Weekly, `12` Monthly, `1` Ad-hoc) |
| `IdealSolution` | Single line of text | Optional user suggestion |
| `ExpectedBenefits` | Single line of text | Optional expected benefits |
| `SubmittedByEmail` | Single line of text | Auto-filled from `User().Email` |
| `ApprovalStatus` | Choice | `Pending`, `Approved`, `Declined` |
| `DeclineReason` | Multiple lines of text | Required when `ApprovalStatus = "Declined"` |
| `ProjectStatus` | Choice | `Open`, `Picked`, `In Dev`, `Testing`, `Completed`, `Declined` |
| `ProgressPct` | Number | `0` to `100` |
| `PickedByEmail` | Single line of text | Lead developer M365 email |
| `TeamSplitsJSON` | Multiple lines of text | Stores team & % share JSON, e.g. `[{"name":"Vikram Kumar","email":"...","sharePct":60},...]` |
| `SplitApprovedBySes` | Yes/No | Default `No` when >1 teammate; set `Yes` when Ses saves `100%` |
| `TechnologiesUsed` | Single line of text | Comma-separated tags (e.g. `Power Apps, Power Automate`) |
| `DeployedURL` | Single line of text | Link to live tool once built |
| `ProgressNotes` | Multiple lines of text | Latest developer status note |
| `FinancialYear` | Single line of text | Example: `FY 2026-27` (`Oct 2026 – Sep 2027`) |

---

### List 3: `Automation_Ideas`
*(Stores quick employee ideas + upvotes — zero points)*

| Column Name | Type | Values / Notes |
|---|---|---|
| `Title` | Single line of text | Idea title |
| `CategoryTag` | Choice | `Automation`, `Power Apps`, `Power Automate`, `Copilot`, `Reporting` |
| `Description` | Multiple lines of text | Short problem & idea summary |
| `SubmittedByEmail` | Single line of text | Auto-filled from `User().Email` |
| `VotesCount` | Number | Total upvotes |
| `VotedByEmails` | Multiple lines of text | Semicolon-separated voter emails so each user votes once |
| `IdeaStatus` | Choice | `Pending Approval`, `Approved`, `Declined` |
| `DeclineReason` | Multiple lines of text | Required if Ses declines |
| `FinancialYear` | Single line of text | e.g. `FY 2026-27` |

---

## Stage 2: Create the Canvas App & Auto-Login Formula (`App.OnStart`)

1. Open **make.powerapps.com -> + Create -> Blank app -> Blank canvas app (Tablet layout)**.
2. Click **Data** icon (left bar) -> **Add data -> SharePoint** -> select your SharePoint site -> add all 3 lists: `App_Roles`, `Automation_Requests`, `Automation_Ideas`.
3. Select **App** (top of Tree View) -> choose **OnStart** property and paste:

```powerfx
// Auto-detect logged-in Microsoft 365 user (NO login screen!)
Set(varUserEmail, Lower(User().Email));
Set(varRoleRecord, LookUp(App_Roles, Lower(Email) = varUserEmail));
Set(varUserRole, Coalesce(varRoleRecord.AppRole.Value, "Employee"));

Set(varIsApprover, varUserRole = "Approver"); // True ONLY for Ses Priye
Set(varCanViewReports, varUserRole = "Approver" || varUserRole = "Leadership"); // Ses, Sol, Kumaran

// Oct–Sep Financial Year calculation
Set(
    varCurrentFY,
    With(
        { startYr: If(Month(Today()) >= 10, Year(Today()), Year(Today()) - 1) },
        "FY " & startYr & "-" & Right(Text(startYr + 1), 2)
    )
);
Set(varSelectedFY, varCurrentFY);
```

4. Click the `...` next to **App** -> **Run OnStart** to test immediately.

---

## Stage 3: Build the 6 Screens (1-to-1 Match with This POC)

| Screen Name | Purpose | Key Power Fx Formulas |
|---|---|---|
| `scrDashboard` | Role-aware home (`Ses Control Center` / `Sol & Kumaran Overview` / `Employee Home`) | Approval buttons `Visible: varIsApprover`; Executive Summary KPIs `Sum(Filter(Automation_Requests, FinancialYear = varSelectedFY && ProjectStatus.Value = "Completed"), AnnualHoursSaved)` |
| `scrSubmitRequest` | Form 1: Simple Request Form + Similar Project Check gallery | Right-hand check gallery: `Filter(Automation_Requests, varTitleInput.Text in Title || varTitleInput.Text in Description)` |
| `scrIdeaBoard` | Form 2: Share Idea + Vote button (`1 vote per user`) | On vote click check `!(varUserEmail in ThisItem.VotedByEmails)` before incrementing `VotesCount` |
| `scrBrowsePick` | Pick Ses-approved open requests | Pick button `Visible: ThisItem.ApprovalStatus.Value = "Approved" && ThisItem.ProjectStatus.Value = "Open"` -> `Patch` `PickedByEmail: varUserEmail`, `ProjectStatus: {Value: "Picked"}` |
| `scrMyTasks` | Developer updates status, URL, technologies, and nominates collaborators | **Do NOT show `%` inputs here!** On collaborator change, reset `SplitApprovedBySes: false` and show label `"Pending Ses % Split"`. |
| `scrReports` | Sol, Kumaran & Ses Executive Reports (`Oct–Sep` chart + Dept breakdown) | Accessible via sidebar button with `Visible: varCanViewReports` |

### Enforcing Ses-Only Team `% Split` in Power Apps
On Ses Priye's tracker (`scrDashboard` -> inline split panel):
- Visible rule: `varIsApprover`
- Input sliders/boxes for each team member (`pct1`, `pct2`, ...)
- Save button `DisplayMode`:
  ```powerfx
  If(Value(txtPct1.Text) + Value(txtPct2.Text) = 100, DisplayMode.Edit, DisplayMode.Disabled)
  ```
- When clicked, `Patch` `TeamSplitsJSON` and `SplitApprovedBySes: true`.

---

## Stage 4: Set Up 4 Simple Power Automate Email Flows

Go to **make.powerautomate.com -> + Create -> Automated cloud flow**:

1. **New Request -> Email Ses Priye**
   - Trigger: *When an item is created* (`Automation_Requests`)
   - Action: *Send an email (V2)* to `sespriye@kpmg.com` with Request Title & link to Power App.
2. **Ses Approved / Declined -> Email Requester**
   - Trigger: *When an item or file is modified* (`Automation_Requests`) + Condition: `ApprovalStatus` changed from `Pending`.
   - Action: Send Approval or Decline Reason email to `SubmittedByEmail`.
3. **Developer Added Collaborators -> Alert Ses to Assign `% Split`**
   - Trigger: *When an item is modified* (`Automation_Requests`) + Condition: `SplitApprovedBySes = false` and `TeamSplitsJSON` contains >1 person.
   - Action: Email `sespriye@kpmg.com` ("Please assign Team % Split for RequestID").
4. **New Idea -> Email Ses Priye**
   - Trigger: *When an item is created* (`Automation_Ideas`)
   - Action: Email `sespriye@kpmg.com` to Accept/Decline idea.

---

## Stage 5: How Financial Year Archive (`Oct–Sep`) Works Automatically

You **never** need to duplicate SharePoint lists next October!
- Every new item automatically stamps `FinancialYear = "FY 2026-27"` (Oct 2026 – Sep 2027).
- On Oct 1, 2027, `varCurrentFY` automatically switches to `"FY 2027-28"`.
- Sol, Kumaran & Ses can use the header dropdown (`FY 2026-27` / `FY 2025-26 Archive`) at any time to switch between active and historical archived data in **Read-Only** mode (`DisplayMode: If(varSelectedFY = varCurrentFY, DisplayMode.Edit, DisplayMode.Disabled)`).
