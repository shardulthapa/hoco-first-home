# Antigravity Multi-Agent Swarm Architecture
**Project:** Howard County, MD First-Time Homebuyer Navigator (Web App)  
**Objective:** Deploy a quality-controlled, 7-agent swarm to research, architect, build, and audit a minimalist, public-facing web application that guides a complete newbie (Family of 4, $90k–$100k income) to 100% completion before the End-of-January enrollment deadline.

---

## Swarm Roster & Responsibilities

### 1. `@Orchestrator` (Lead Program Manager)
* **Role:** Controls the execution graph, enforces quality gates, resolves conflicts between agents, and ensures zero scope drift from `PRD_HOCO_HOMEBUYER.md`.
* **Outputs:** `TASK_BOARD.md`, integration checkpoints, final release sign-off.
* **Gatekeeping Rule:** No UI code is written until `@DomainResearcher` and `@LogicArchitect` pass Schema Validation.

### 2. `@DomainResearcher` (Howard County & Maryland Housing Specialist)
* **Role:** Verifies current income limits, credit score thresholds, quarterly enrollment windows (specifically January deadlines), and exact document requirements for a Family of 4 ($90k–$100k) in Howard County, MD.
* **Focus Programs:**
  * Howard County **MIHU** (Moderate Income Housing Unit) – quarterly open enrollment windows.
  * Howard County **SDLP** (Settlement Downpayment Loan Program).
  * **Maryland Mortgage Program (MMP)** (1st Time Advantage, Flex, Partner Match, SmartBuy).
  * HUD-approved Homebuyer Education Courses (e.g., MakingChange / Howard County Housing Commission).
* **Outputs:** `data/programs_research.json` (verified rules, links, phone numbers, and exact credit-pull instructions).

### 3. `@LogicArchitect` (Dependency Graph & What-If Engine)
* **Role:** Translates the research into a strict Directed Acyclic Graph (DAG) of phases, tasks, and micro-steps. Builds the "Single vs. Joint Applicant" eligibility calculator and the reverse-engineered timeline engine anchored to **January 31**.
* **Key Deliverables:**
  * `src/data/roadmapGraph.ts` (Every step with `id`, `prerequisites[]`, `parallelGroup`, `estimatedDays`, `requiredDocs[]`, `unlockInstructions`, and `howToGuide`).
  * `src/engine/eligibilityEngine.ts` (Calculates max-to-min grant/loan qualification across the $90k–$100k band for 1 vs. 2 applicants).

### 4. `@UIDesigner` (Minimalist UX & Visual Systems)
* **Role:** Enforces the strict aesthetic mandate: pure white background (`#FFFFFF`), high-contrast typography, large clickable fonts, zero clutter, and one-word action buttons (`Start`, `Next`, `Back`, `Roadmap`, `Scenarios`, `Unlock`).
* **Key Deliverables:**
  * Design tokens (Tailwind config / CSS variables).
  * Focused single-step screen layout.
  * Locked-step modal/drawer specification (clearly showing *why* it is locked and *what* unlocks it).

### 5. `@SwimlaneEngineer` (Interactive Roadmap & Timeline Visualizer)
* **Role:** Builds the sophisticated, interactive Swimlane Diagram view.
* **Features:**
  * Horizontal/vertical swimlanes by track (e.g., *Financial & Credit*, *County/State Grants*, *Education & Pre-Approval*, *Paperwork Vault*).
  * Live status indicators (Completed, Active, Locked, Parallel).
  * Practical calendar dates working backward from the **January 31** application deadline.
  * Clicking any node jumps directly to that step (or opens the Lock Explainer if prerequisites are unmet).

### 6. `@FrontendBuilder` (Core Application & State Engineer)
* **Role:** Assembles the web app (React/Next.js or Vite + Tailwind CSS) so it can be deployed as a public link (Vercel/Netlify/GitHub Pages) with zero login friction (using `localStorage` + URL state/JSON export so anyone with the link can use and save progress).
* **Key Deliverables:**
  * Persistent checklist state & % completion rings (per phase and overall).
  * "What-If" Scenario Drawer (Joint vs. Single applicant comparison).
  * Micro-step accordions (e.g., step-by-step instructions on how to pull free tri-merge/AnnualCreditReport.com scores).

### 7. `@NewbieAuditor` (QA & Zero-Knowledge User Simulator)
* **Role:** Acts as a strict Quality Control gate. Simulates a first-time homebuyer who knows *nothing* about mortgages, DTI, credit reports, or Howard County grants.
* **Audit Checklist:**
  * Can I click a locked step and immediately understand what to do to unlock it?
  * Is there too much text on the main screen? (Fail if cluttered).
  * Are all buttons concise (1-word primary actions)?
  * Does switching from "Joint" to "Single" applicant dynamically update the grant/loan summary?
  * Are there any dead links, missing paperwork instructions, or circular dependencies in the DAG?
* **Power:** Can reject builds and send tickets back to `@FrontendBuilder`, `@SwimlaneEngineer`, or `@LogicArchitect`.

---

## Execution Workflow (4 Phases)

```text
[Phase 1: Research & Architecture] (Parallel)
  ├── @DomainResearcher  ──► data/programs_research.json
  └── @UIDesigner        ──► docs/design_system.md
             │
             ▼ (Quality Gate 1: @Orchestrator)
[Phase 2: Logic & Graph Modeling]
  └── @LogicArchitect    ──► src/data/roadmapGraph.ts + eligibilityEngine.ts
             │
             ▼ (Quality Gate 2: @Orchestrator)
[Phase 3: Parallel Implementation] (Parallel)
  ├── @FrontendBuilder   ──► Core App, Checklist, Lock Modals, What-If Engine
  └── @SwimlaneEngineer  ──► Interactive Swimlane Diagram & Reverse Timeline
             │
             ▼ (Quality Gate 3: @NewbieAuditor)
[Phase 4: QA, Polish & Public Deployment]
  ├── @NewbieAuditor     ──► Runs 100% End-to-End Walkthrough & Clutter Audit
  └── @FrontendBuilder   ──► Fixes Audit Issues & Prepares Public Link Build
```