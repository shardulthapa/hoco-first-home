# Product Requirements Document (PRD)
**App Name:** HoCo First-Home Navigator  
**Target User:** First-Time Homebuyer in Howard County, Maryland  
**Household Profile:** Family of 4 (2 Adults, 2 Children) | Household Income: $90,000 – $100,000  
**Target Deadline:** All core applications & prerequisites completed by **January 31** (to align with Q1 quarterly open enrollment windows, e.g., MIHU).  
**Deployment:** Public web application accessible by anyone with the link (no mandatory account creation; progress saved locally in browser with export/import option).

---

## 1. Core Functional Requirements

### A. Income & Benefit Qualification Engine ($90k–$100k Range)
The app must evaluate the user's position across the $90,000 to $100,000 range and clearly map **Maximum Benefits** vs. **Minimum/Baseline Benefits**:
* **Howard County Programs:** MIHU (Moderate Income Housing Unit) eligibility, SDLP (Settlement Downpayment Loan Program).
* **Maryland State Programs:** Maryland Mortgage Program (MMP), 1st Time Advantage, Down Payment Assistance (DPA), Partner Match.
* **Dynamic Action Steps:** For every grant/loan the user qualifies for, the app must inject the exact qualification tasks into their checklist.

### B. "What-If" Applicant Scenario Toggle (Joint vs. Single)
* Users can toggle between:
  1. **Joint Application (Husband + Wife)**
  2. **Single Applicant (Adult 1 Only)**
  3. **Single Applicant (Adult 2 Only)**
* **Output:** A concise, scannable "What-If Summary" card showing:
  * Estimated Qualifying Income & Grant Tier (e.g., whether dropping one income unlocks a higher-tier county grant vs. reduces max loan purchasing power).
  * Credit Score Rule reminder (lenders use the *lower* middle credit score on joint applications).
  * Debt-to-Income (DTI) impact.

### C. Dependency-Locked Checklist & Micro-Steps
* **Granular Micro-Steps:** Every high-level step breaks down into actionable mini-steps.
  * *Example (Credit Score):* Do not just say "Check credit." Provide exact instructions: where to go (`AnnualCreditReport.com` for free reports, how to check FICO Score 2/4/5 mortgage scores, what errors to dispute, and which PDF to save).
* **Parallel vs. Dependent Execution:**
  * Steps with no unmet prerequisites are **Unlocked** (can be done simultaneously).
  * Steps with unmet prerequisites are **Locked**.
* **Locked Step Behavior (CRITICAL):**
  * Clicking a locked step MUST NOT do nothing.
  * It must open a clean modal/card showing:
    1. **Locked Status:** Why it is locked.
    2. **Prerequisites Required:** Clickable links to the exact unfinished steps needed to unlock it.
    3. **Preparation List:** What documents/items will be needed once unlocked.
* **Progress Tracking:** Live percentage (`%`) completion for the current phase and overall journey.

### D. Reverse-Engineered Timeline (End-of-January Anchor)
* All tasks must have a practical duration and a **Target Completion Date** calculated backward from **January 31**.
* Visual alerts if a task is on the critical path to make the January quarterly enrollment window.

---

## 2. UI / UX Design Mandate (Strict)

1. **Pure White Canvas:** Background must be `#FFFFFF` with dark, high-contrast text (`#111827`).
2. **Large, Scannable Typography:** Headings and step titles must be large, clean, and effortless to read and click.
3. **Minimal Screen Density:** The main view focuses **only** on the current active step(s). Hide deep instructions behind clean expandable toggles or step modals so the screen never feels cluttered.
4. **One-Word Primary Navigation Buttons:**
   * Use crisp, single-word buttons wherever possible: `Start`, `Next`, `Back`, `Roadmap`, `Scenarios`, `Checklist`, `Unlock`, `Done`.
5. **Interactive Swimlane Diagram (`Roadmap` View):**
   * A sophisticated, visual swimlane diagram displaying multiple parallel tracks (e.g., *Credit & Finances*, *Documents*, *Education*, *County/State Grants*, *Lender Pre-Approval*).
   * Shows milestones, dependency arrows, completion checkmarks, lock icons, and practical timeline dates.
   * Fully interactive: clicking any node opens that step or its lock requirements.

---

## 3. Technical Stack Recommendation
* **Framework:** React + TypeScript + Vite (fast, lightweight, easy to host publicly on Vercel/Netlify).
* **Styling:** Tailwind CSS (strictly enforcing the white-background, large-font design system).
* **Swimlane Diagram:** Custom SVG/CSS Grid Swimlane or `React Flow` (customized to match the ultra-clean white aesthetic).
* **State Persistence:** `localStorage` with a one-click `Reset` and `Export` option.