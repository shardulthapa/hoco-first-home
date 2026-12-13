# HoCo First-Home Navigator — UI/UX Design System

**Owner:** `@UIDesigner`  
**Consumers:** `@FrontendBuilder`, `@SwimlaneEngineer`, `@LogicArchitect`, `@NewbieAuditor`  
**Data Contract Alignment:** [`docs/data_contract.schema.json`](./data_contract.schema.json)  
**Product Requirements Alignment:** [`docs/PRD_HOCO_HOMEBUYER.md`](./PRD_HOCO_HOMEBUYER.md)  
**Target User Profile:** Zero-knowledge first-time homebuyer in Howard County, MD (Family of 4: 2 Adults, 2 Children | `$90,000–$100,000` income | **January 31** Q1 enrollment deadline)

---

## 1. Core Design Philosophy & Anti-Clutter Rules

1. **Pure White Canvas (`#FFFFFF` Everywhere):** The page background, workspace surface, modal cards, scenario drawer, and swimlane canvas are strictly `#FFFFFF`. Off-white, gray, or cream page backgrounds are forbidden.
2. **One Focused Task at a Time:** A complete newbie must never confront a dense dashboard or wall of text. The primary workspace centers a single active step (`max-w-3xl`), hiding granular micro-steps (`how_to_complete`) and paperwork details (`required_documents`) inside clean progressive-disclosure accordions.
3. **Zero Dead Clicks on Locked Steps:** Locked steps must **never** use HTML `disabled` or faded, non-interactive styling. Every locked row or swimlane node is an interactive trigger (`cursor-pointer`, `aria-haspopup="dialog"`) that opens the **Locked-Step Explainer Modal**.
4. **Strict One-Word Primary Action Buttons:** Every primary CTA and primary navigation control uses a single crisp English word (`Start`, `Next`, `Back`, `Roadmap`, `Scenarios`, `Checklist`, `Unlock`, `Done`, or `step.one_word_action`). Multi-word button labels (e.g., *"Mark as Complete"*, *"View Roadmap"*, *"See Prerequisites"*) are automatic QA failures.
5. **Tabular Financial & Deadline Precision:** All dollar figures, AMI percentages, completion percentages, credit scores, and reverse-engineered countdown dates use `font-variant-numeric: tabular-nums` so numbers never shift horizontally during interactive updates.

---

## 2. Color System & Contrast Tokens (WCAG AA / AAA Verified)

### 2.1 Core Canvas, Ink & Surface Tokens

> **Rule:** `#F9FAFB` (`--bg-subtle`) is restricted exclusively to interactive hover states, recessed slider/segmented-control tracks, and callout strips. At least **92% of the viewport** must remain pure `#FFFFFF`.

| Token (`CSS Variable`) | Hex | Tailwind Utility | Contrast vs `#FFFFFF` | WCAG Rating | Permitted Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | `bg-[#FFFFFF]` / `bg-white` | — | — | Page background, workspace, modals, drawer, swimlane canvas, node cards |
| `--bg-subtle` | `#F9FAFB` | `bg-[#F9FAFB]` / `bg-gray-50` | — | — | Row/node `:hover` fill, callout quote strip, segmented toggle track |
| `--bg-backdrop` | `rgba(17, 24, 39, 0.40)` | `bg-[#111827]/40 backdrop-blur-[2px]` | — | — | Modal and slide-over drawer overlay dim |
| `--ink-primary` | `#111827` | `text-[#111827]` / `text-gray-900` | **17.74 : 1** | **AAA** | Headlines, body instructions, active buttons, active borders |
| `--ink-secondary` | `#374151` | `text-[#374151]` / `text-gray-700` | **10.31 : 1** | **AAA** | Plain-English summaries, accordion prose, micro-step tips |
| `--ink-muted` | `#4B5563` | `text-[#4B5563]` / `text-gray-600` | **7.56 : 1** | **AAA** | Metadata, due-date labels, locked step titles, cost tags |
| `--ink-subtle` | `#6B7280` | `text-[#6B7280]` / `text-gray-500` | **4.83 : 1** | **AA** | Secondary captions, completed strike-through text *(never `#9CA3AF` for text)* |
| `--border-hairline` | `#E5E7EB` | `border-[#E5E7EB]` / `border-gray-200` | — | — | Standard `1px solid` section dividers, cards, modal borders |
| `--border-locked` | `#D1D5DB` | `border-[#D1D5DB]` / `border-gray-300` | — | — | `1px dashed` or `1.5px dashed` border on locked rows and swimlane nodes |
| `--border-active` | `#111827` | `border-[#111827]` / `border-gray-900` | **17.74 : 1** | **AAA** | `2px solid` active step node, selected scenario toggle, active card focus |
| `--ring-focus` | `#1D4ED8` | `ring-[#1D4ED8]` / `ring-blue-700` | **6.70 : 1** | **AA+** | `2px` keyboard `:focus-visible` outline with `2px` `#FFFFFF` offset |

### 2.2 Semantic Status Accents

Status fills are **only** applied to compact pill badges (`px-2.5 py-0.5 rounded-full`) or `4px` edge indicators—never full-card colored backgrounds.

| Semantic State | Ink / Icon Hex | Contrast vs `#FFFFFF` | Pill Fill Hex | Pill Border Hex | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Completed (`done`)** | `#047857` (Emerald 700) | **5.48 : 1 (AA)** | `#ECFDF5` | `#A7F3D0` | Completed checkmarks, `100%` progress ring, satisfied dependency arrows |
| **Ready / Active (`unlocked`)** | `#111827` / `#1D4ED8` | **17.74 : 1 / 6.70 : 1** | `#EFF6FF` | `#BFDBFE` | Current active step indicator, `Ready` prerequisite badge |
| **Parallel (`is_parallelizable`)** | `#0F766E` (Teal 700) | **5.47 : 1 (AA)** | `#F0FDFA` | `#99F6E4` | `Parallel` badge indicating task can run simultaneously with peers |
| **Locked (`locked`)** | `#4B5563` (Gray 600) | **7.56 : 1 (AAA)** | `#F9FAFB` | `#D1D5DB` (dashed) | Lock icon + `Unlock` trigger pill; fully legible, never faded |
| **Approaching Window** | `#B45309` (Amber 700) | **5.02 : 1 (AA)** | `#FFFBEB` | `#FDE68A` | Steps due within 7 days or non-critical schedule alerts |
| **Critical Path / Hard Gate** | `#B91C1C` (Red 700) | **6.47 : 1 (AA+)** | `#FEF2F2` | `#FECACA` | `is_hard_deadline: true`, `critical_path_step_ids`, **Jan 31** quarterly gate |

### 2.3 Canonical `swimlane_config` Owner Role Accent Tokens

Every item in `swimlane_config.lanes[]` specifies an `owner_role` enum and `color_accent_hex` (`^#[0-9A-Fa-f]{6}$`). All 6 canonical hex tokens below are contrast-verified against `#FFFFFF` and paired with a mandatory geometric icon so colorblind users never rely on hue alone.

| `lanes[].owner_role` (Exact Schema Enum) | `color_accent_hex` | Contrast vs `#FFFFFF` | Subtle Pill Surface | Pill Border | Mandatory Lucide Icon | Visual Character |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `"Homebuyer"` | `#1D4ED8` | **6.70 : 1 (AA+)** | `#EFF6FF` | `#BFDBFE` | `User` | Royal Cobalt (Primary household actions) |
| `"Housing Counselor"` | `#0F766E` | **5.47 : 1 (AA)** | `#F0FDFA` | `#99F6E4` | `GraduationCap` | Deep Teal (HUD education & 1-on-1 intake) |
| `"Lender"` | `#6D28D9` | **7.11 : 1 (AAA)** | `#F5F3FF` | `#DDD6FE` | `Landmark` | Royal Violet (MMP / SDLP participating lender) |
| `"Howard County DHCD"` | `#9A3412` | **7.32 : 1 (AAA)** | `#FFF7ED` | `#FED7AA` | `Building2` | HoCo Terracotta (MIHU & SDLP county review) |
| `"Maryland MMP / State"` | `#9F1239` | **8.01 : 1 (AAA)** | `#FFF1F2` | `#FECDD3` | `ShieldCheck` | Maryland Crimson (State MMP / DPA reservation) |
| `"Realtor & Title"` | `#3F6212` | **6.84 : 1 (AA+)** | `#F7FEE7` | `#D9F99D` | `KeyRound` | Deep Olive (Contract, MIHU unit match & settlement) |

> **Synchronization Note for `@LogicArchitect` & `@SwimlaneEngineer`:** Populate `swimlane_config.lanes[].color_accent_hex` using the exact 6 hex codes above. Use the hex value for the `4px` left lane rail, node left-border accent, and role pill text/icon—never as a full-lane background wash.

---

## 3. Typography, Sizing & Spacing System

### 3.1 Font Stack & Numeric Discipline
* **Primary Font (`--font-sans`):** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
* **OpenType Features:** `font-feature-settings: "cv02", "cv03", "cv04", "cv11"; -webkit-font-smoothing: antialiased;`
* **Tabular Figures (`tabular-nums`):** Mandatory on all percentages (`45%`), currency (`$94,000`), credit scores (`640`), countdowns (`18d before Jan 31`), and step counters (`Step 2 of 6`).

### 3.2 Scannable Type Scale

| Role | Token | Desktop (`>=640px`) | Mobile (`<640px`) | Weight / Tracking / Line-Height | Tailwind Classes | Schema Mapping |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Step Headline** | `--text-display-step` | `36px` (`2.25rem`) | `28px` (`1.75rem`) | `700` / `-0.025em` / `1.15` | `text-[28px] sm:text-4xl font-bold tracking-tight leading-[1.15] text-[#111827]` | `step.title` (`maxLength: 80`) |
| **Modal / Drawer Title** | `--text-heading-lg` | `24px` (`1.5rem`) | `22px` (`1.375rem`) | `700` / `-0.02em` / `1.25` | `text-[22px] sm:text-2xl font-bold tracking-tight leading-snug text-[#111827]` | Lock Modal, `Scenarios`, `Roadmap` |
| **Financial Metric** | `--text-metric` | `30px` (`1.875rem`) | `24px` (`1.5rem`) | `700` / `-0.02em` / `1.2` | `text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#111827]` | `benefit_summary.*`, Income readout |
| **Clickable Step Row** | `--text-step-row` | `20px` (`1.25rem`) | `18px` (`1.125rem`) | `600` / `-0.01em` / `1.35` | `text-lg sm:text-xl font-semibold leading-[1.35] text-[#111827]` | Checklist rows, Lock Modal prereqs |
| **Plain-English Summary** | `--text-summary` | `18px` (`1.125rem`) | `17px` (`1.0625rem`) | `400` / `0` / `1.6` | `text-[17px] sm:text-lg font-normal leading-[1.6] text-[#374151] max-w-[62ch]` | `step.plain_english_summary` (`<=240ch`) |
| **Instructional Body** | `--text-body` | `16px` (`1rem`) | `16px` (`1rem`) | `400` / `0` / `1.6` | `text-base font-normal leading-relaxed text-[#111827]` | `how_to_complete[].instruction`, `pros`/`cons` |
| **1-Word Action CTA** | `--text-cta` | `18px` (`1.125rem`) | `16px` (`1rem`) | `600` / `-0.01em` / `1` | `text-base sm:text-lg font-semibold leading-none` | Primary & Secondary buttons |
| **Swimlane Node Title** | `--text-node` | `15px` (`0.9375rem`) | `14px` (`0.875rem`) | `600` / `-0.01em` / `1.3` | `text-sm sm:text-[15px] font-semibold leading-[1.3]` | Swimlane node cards |
| **Metadata & Badges** | `--text-meta` | `14px` (`0.875rem`) | `13px` (`0.8125rem`) | `500` / `0` / `1.4` | `text-[13px] sm:text-sm font-medium text-[#4B5563]` | Due dates, cost tags, program chips |
| **Eyebrow Label** | `--text-eyebrow` | `12px` (`0.75rem`) | `12px` (`0.75rem`) | `600` / `+0.06em` / `1.2` | `text-xs font-semibold uppercase tracking-wider text-[#4B5563]` | `PHASE 1 OF 4`, `LOCKED STEP` *(12px hard floor)* |

### 3.3 Spacing, Containers & Hit-Target Tokens

* **Global Top Navbar:** `h-16` (`64px`), `max-w-6xl mx-auto px-4 sm:px-8`, sticky top with `bg-[#FFFFFF] border-b border-[#E5E7EB]`.
* **Focused Single-Step Workspace:** `max-w-3xl mx-auto px-5 sm:px-10 pt-8 pb-20`. Generous whitespace around a single column eliminates peripheral distraction.
* **Swimlane Roadmap Canvas:** `max-w-[1400px] mx-auto px-4 sm:px-8 py-6`.
* **Vertical Breathing Room:** `space-y-8` (`32px`) between major workspace blocks; `p-6 sm:p-8` (`24px–32px`) inside modals and drawers.
* **Interactive Hit-Target Floor:**
  * Primary Action Buttons & Clickable Step Rows: **`min-h-[52px]`** (`52px–64px`) — exceeds WCAG 2.5.5 AAA (`44×44px`).
  * Secondary Navigation Buttons & Segmented Toggles: **`min-h-[44px]`** (`44px–48px`).
  * Accordion Triggers: **`min-h-[60px]`** full-width clickable bar.
* **Screen Density Budget (Enforced by `@NewbieAuditor`):**
  * Maximum **1** active step detailed on the main workspace at any moment.
  * Maximum **3** metadata pills above a step headline (Owner Role + Target Due Date + Parallel/Critical status).
  * Micro-steps (`how_to_complete`) and Documents (`required_documents`) live inside progressive-disclosure accordions so initial viewport load stays calm and scannable above the fold.

### 3.4 Progress Rings & Completion Bars

* **Overall Journey Ring (Top Navbar):**
  * `36px × 36px` SVG ring (`stroke-width="3.5"`), track `#E5E7EB`, progress arc `#111827` (transitions to Emerald `#047857` at `100%`), paired with `text-sm font-bold tabular-nums text-[#111827]` (e.g., `42%`).
  * Formula: `Math.round((completedActiveSteps / totalApplicableStepsForMode) * 100)`.
* **Phase Progress Bar (Workspace Phase Strip):**
  * Clean `6px` rounded bar (`h-1.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden`) with fill `bg-[#111827]` (`bg-[#047857]` when phase reaches `100%`), `transition-all duration-300 ease-out`.

---

## 4. Strict One-Word Primary Action Vocabulary & Button States

### 4.1 Canonical One-Word Button Dictionary

Every button in the application must use a single word (`^[A-Za-z]+$`, max 15 characters). Icons (`←`, `→`, `✓`, `🔒`, `✕`) may accompany the single word for directional clarity, but **never** extra words.

| Category | Allowed 1-Word Labels | Exact Trigger Behavior |
| :--- | :--- | :--- |
| **Global Shell Views** | `Start`, `Checklist`, `Roadmap`, `Scenarios` | `Start`: exits welcome state into Step 1. `Checklist`: opens Focused Single-Step Workspace. `Roadmap`: switches to Interactive Swimlane Diagram. `Scenarios`: opens What-If Scenario Drawer. |
| **Step Traversal** | `Next`, `Back`, `Done`, `Unlock`, `Close`, `Replay`, `Show` | `Next`: loads next unlocked step (via Guided Transition Screen). `Back`: returns to previous step. `Done`: marks current unlocked step complete and launches Guided Transition Screen. `Unlock`: opens Lock Modal (from row/node) or jumps straight to first ready prerequisite (inside Lock Modal). `Close`: dismisses modal/drawer. `Replay` / `Show`: smoothly fades the step's auto-faded description and mini-checklist back in (`0.8s ease-in-out`). |
| **Schema `step.one_word_action`** | `Check`, `Gather`, `Enroll`, `Book`, `Compare`, `Verify`, `Apply`, `Submit`, `Upload`, `Save`, `Review` | Action verb bound directly from `step.one_word_action`. Shown on unlocked Checklist rows, unlocked Swimlane nodes, and as the progressive-disclosure starter CTA when entering an unstarted step. |
| **Persistence Utilities** | `Export`, `Import`, `Reset`, `Undo`, `Critical` | `Export`/`Import`/`Reset`: localStorage JSON backup controls in subtle footer. `Undo`: reverts accidental step completion. `Critical`: 1-word filter toggle on `Roadmap` to spotlight `critical_path_step_ids`. |

### 4.2 Button Component Variants & States

| Variant | Visual Specification (Tailwind Classes) | States (`:hover`, `:focus-visible`, `:active`) |
| :--- | :--- | :--- |
| **Primary CTA** (`Start`, `Done`, `Next`, `[one_word_action]`, Modal `Unlock`) | Soft Light-Green 3D Tactile Button: `bg-[#A5D6A7] text-[#1B4332]` (**8.14:1 AAA** contrast), `border border-[#81C784] border-b-[4px] border-b-[#66BB6A] rounded-2xl px-7 py-3.5 min-h-[54px] text-base sm:text-lg font-bold shadow-[0_4px_12px_rgba(102,187,106,0.22)] transition-all duration-200 ease-in-out cursor-pointer` | `hover:bg-[#81C784] hover:border-b-[#4CAF50]` · `active:translate-y-[2px] active:border-b-[2px] active:shadow-[0_2px_6px_rgba(102,187,106,0.16)]` · `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] focus-visible:ring-offset-2` |
| **Secondary CTA** (`Back`, `Close`, inactive nav tabs) | `inline-flex items-center justify-center gap-2 bg-[#FFFFFF] text-[#111827] border border-[#E5E7EB] rounded-xl px-5 py-3 min-h-[48px] text-base font-semibold cursor-pointer transition-colors duration-150` | `hover:bg-[#F9FAFB] hover:border-[#D1D5DB]` · `active:bg-[#F3F4F6]` · `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2` |
| **Completed Toggle** (`✓ Done`) | `inline-flex items-center justify-center gap-2 bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] rounded-xl px-6 py-3 min-h-[48px] text-base font-semibold cursor-pointer` | `hover:bg-[#D1FAE5]` (Clicking toggles completion or paired with subtle `Undo` button alongside `Next` Primary CTA) |
| **Locked Trigger** (`🔒 Unlock`) | `inline-flex items-center justify-center gap-2 bg-[#FFFFFF] text-[#4B5563] border border-dashed border-[#D1D5DB] rounded-xl px-4 py-2.5 min-h-[44px] text-sm sm:text-base font-semibold cursor-pointer transition-all duration-150` | `hover:bg-[#F9FAFB] hover:text-[#111827] hover:border-solid hover:border-[#4B5563]` · **NEVER `disabled`!** Always sets `aria-haspopup="dialog"`. |

---

## 5. Component Blueprints & Interaction Rules

### 5.1 Global Navigation Bar & Focused Single-Step Workspace (`Checklist` View)

#### Desktop & Mobile Wireframe Blueprint
```text
+----------------------------------------------------------------------------------+
| HoCo First-Home Navigator  [Jan 31 Goal]     [Checklist] [Roadmap] [Scenarios] 42%|
+----------------------------------------------------------------------------------+
                                  (Pure #FFFFFF Canvas)

          PHASE 1 OF 4 · FOUNDATION                                   2 of 4 (50%)
          [████████████████████░░░░░░░░░░░░░░░░░░░░]
          [Foundation]   [Education]   [Preapproval]   [Grants]    [Steps (4) ▾]

          [● Homebuyer]   [Target: Jan 08 · 23d before Jan 31]   [⇈ Parallel]

          Pull all three mortgage credit reports & FICO 2/4/5 scores

          Mortgage lenders and Howard County grant programs do not use Credit
          Karma VantageScores. Pull your official tri-bureau reports and verify
          the middle mortgage score for both adults before speaking to a lender.

          Supports: MIHU · HoCo SDLP · MMP 1st Time Advantage

          +----------------------------------------------------------------------+
          | How to complete                                      [4 steps]   [+] |
          +----------------------------------------------------------------------+
          |  (When expanded:)                                                    |
          |  (1) Visit AnnualCreditReport.com to download free Equifax,          |
          |      Experian, and TransUnion PDFs for both adults.                  |
          |      [↗ AnnualCreditReport.com]                                      |
          |      ┌────────────────────────────────────────────────────────────┐  |
          |      │ Tip: Save each PDF as "Lastname_Bureau_Jan2027.pdf".       │  |
          |      └────────────────────────────────────────────────────────────┘  |
          |  (2) Check FICO Score 2, 4, and 5 via MyFICO or lender soft-pull...  |
          +----------------------------------------------------------------------+
          | Required documents                                   [2 items]   [+] |
          +----------------------------------------------------------------------+
          |  (When expanded:)                                                    |
          |  [ ] Tri-Bureau Credit Report PDFs                          [Free]   |
          |      Download free weekly reports from AnnualCreditReport.com.       |
          +----------------------------------------------------------------------+

          +----------------------------------------------------------------------+
          |  [ ] I have saved all 3 credit report PDFs and recorded our middle   |
          |      mortgage FICO score (640+ target for MMP / HoCo programs).      |
          +----------------------------------------------------------------------+

          [← Back]                                                     [ Check ]
                                       (Transitions to [ Done ] -> [ Next → ])
```

#### Workspace Data-Binding & Progressive Disclosure Rules
1. **Reverse-Calibrated Due Date Calculation:**
   * Anchor date: `const deadline = new Date(meta.target_enrollment_deadline + 'T00:00:00')` (`2027-01-31`).
   * Target Completion Date: `deadline - step.timeline.due_days_before_deadline` days (formatted `MMM DD`, e.g., `Jan 08`).
   * Display format: `Target: {MMM DD} · {due_days_before_deadline}d before Jan 31` (append `· Hard Cutoff` in `#B91C1C` when `step.timeline.is_hard_deadline === true` or `step_id` is in `swimlane_config.critical_path_step_ids`).
2. **Accordion Progressive Disclosure State:**
   * On initial step entry, both `How to complete` (`how_to_complete[]`) and `Required documents` (`required_documents[]`) start **collapsed** so the user absorbs the headline, plain-English summary, and completion goal in under 3 seconds without scrolling.
   * If `required_documents` is empty (`[]`), render a non-expandable single quiet row: `Required documents — None needed for this step`.
3. **Deterministic Primary CTA State Machine (Single Right-Hand Primary Button):**
   * **State 1 — Unstarted & Guide Collapsed:** Primary button displays `[step.one_word_action]` (e.g., `Check`, `Gather`, `Enroll`). Clicking it smoothly expands the `How to complete` accordion and scrolls/focuses micro-step `1`.
   * **State 2 — Guide Expanded OR Completion Checkbox Ticked (Step Incomplete):** Primary button displays `Done`.
     * If the user ticks the `step.completion_criteria` checkbox directly (even without opening the accordion), the button immediately displays `Done`.
     * Clicking `Done` marks the step complete in state/`localStorage`, checks the criteria box if unchecked, updates the Phase & Overall `%` progress rings, and checks whether any downstream steps just unlocked (showing a quiet 3-second inline toast: `Unlocked: {downstreamStep.title}`).
   * **State 3 — Step Completed:** Primary button displays `Next →` (`Next` label + right arrow icon) to advance immediately to the next recommended unlocked step, accompanied by a `✓ Done` status pill/button (clicking `✓ Done` offers 1-click toggle/undo).
4. **Inline Phase Step Switcher (`[Steps (N) ▾]`):**
   * Clicking the phase tab or `[Steps (N) ▾]` reveals a clean list of steps in the selected phase (`min-h-[60px]` rows).
   * Unlocked rows show `●`, `step.title`, due date, and `[step.one_word_action]`.
   * Completed rows show `✓` (`#047857`), `step.title`, and `Done`.
   * Locked rows show `🔒` (`#4B5563`), `step.title` (full `#4B5563` contrast, dashed `#D1D5DB` border), and `[🔒 Unlock]`. Clicking anywhere on a locked row opens the **Locked-Step Explainer Modal**.

---

### 5.2 Locked-Step Explainer Modal (CRITICAL)

> **Non-Negotiable Requirement:** Clicking **ANY** locked step in the Phase Checklist, Step Switcher, or Swimlane `Roadmap` view **MUST** open this modal immediately. Locked steps are never unclickable or silently ignored.

#### Wireframe Blueprint
```text
+----------------------------------------------------------------------+
|  [🔒 LOCKED STEP]                                              [ ✕ ] |
|                                                                      |
|  Apply for Howard County MIHU Eligibility Certificate                |
|  Target: Jan 26 · 5d before Jan 31 · Hard Cutoff                     |
|                                                                      |
|  ┌────────────────────────────────────────────────────────────────┐  |
|  │ Why this step is locked                                        │  |
|  │ Howard County DHCD requires your HUD Homebuyer Education       │  |
|  │ Certificate and recent income verification packet before       │  |
|  │ accepting a Q1 January open-enrollment application.            │  |
|  └────────────────────────────────────────────────────────────────┘  |
|  (Bound to: step.unlock_instructions)                                |
|                                                                      |
|  COMPLETE FIRST TO UNLOCK (1 OF 2 REMAINING)                         |
|  +----------------------------------------------------------------+  |
|  | ● Complete HUD Homebuyer Education Class             [Enroll →]|  |
|  |   Due Jan 15 · Ready to start now                              |  |
|  +----------------------------------------------------------------+  |
|  +----------------------------------------------------------------+  |
|  | ✓ Gather 2 Years Tax Returns, W-2s & 30-Day Paystubs   [Done]  |  |
|  +----------------------------------------------------------------+  |
|  (Bound to: step.depends_on[] -> resolved against step objects)      |
|                                                                      |
|  PREPARE AHEAD (DOCUMENTS NEEDED ONCE UNLOCKED)                      |
|  • HUD Counseling Completion Certificate (Issued by MakingChange)    |
|  • Signed MIHU Household Income Affidavit (Free · HoCo DHCD Portal)  |
|  (Bound to: step.required_documents[])                               |
|                                                                      |
|  [ Close ]                                              [  Unlock  ] |
+----------------------------------------------------------------------+
```

#### Interaction & DAG Resolution Rules
1. **Section A — Why It Is Locked:**
   * Renders `step.unlock_instructions` inside a pure `#FFFFFF` / `#F9FAFB` callout with a `4px solid #111827` left border so a first-time buyer immediately grasps the real-world reason for the sequence.
2. **Section B — Clickable Prerequisite Steps (`step.depends_on[]`):**
   * Maps every `prereqId` in `step.depends_on` to its full `Step` record:
     * **Unfinished & Currently Unlocked Prerequisite:** Styled with `border border-[#111827] bg-[#FFFFFF] hover:bg-[#F9FAFB] min-h-[60px] rounded-xl p-4 cursor-pointer`. Shows `● Ready to start now` (`#1D4ED8`), `prereq.title`, and `[prereq.one_word_action] →`. **Clicking jumps immediately to that prerequisite in the Focused Single-Step Workspace and closes the modal.**
     * **Unfinished & Also Locked Prerequisite (Transitive Dependency):** Shows `🔒 Locked upstream` (`#4B5563`), `prereq.title`, and `Unlock →`. Clicking swaps the modal smoothly to inspect that upstream step (with a breadcrumb back link) **OR** the user can click the primary footer `Unlock` button at any time.
     * **Already Completed Prerequisite:** Shows `✓` (`#047857`), muted title (`text-[#6B7280] line-through`), and `Done` pill (`#ECFDF5`), validating progress already achieved.
3. **Section C — Preparation Paperwork List (`step.required_documents[]`):**
   * Lists every `document_name`, `how_to_get_it`, and `cost_usd` (`Free` when `0`/`null`, else `$XX`) so the household can pre-stage folders while finishing prerequisites. If `required_documents` is empty, render `"No extra documents required once unlocked."`
4. **Primary Footer CTA (`Unlock`):**
   * Clicking `Unlock` performs a breadth-first traversal up `step.depends_on` to find the **earliest unfinished prerequisite that is currently unlocked** (ordered by `due_days_before_deadline` descending / critical path first), closes the modal, switches to `Checklist` view if currently on `Roadmap`, and loads that actionable step.
5. **Accessibility & Keyboard Dismissal:**
   * Uses `role="dialog"`, `aria-modal="true"`, `aria-labelledby="lock-modal-title"`.
   * Traps `Tab` focus inside the modal; pressing `Escape` or clicking the backdrop dismisses the modal and restores focus to the exact row or swimlane node that triggered it.

---

### 5.3 "What-If" Scenario Drawer (`Scenarios`)

#### Wireframe Blueprint
```text
+----------------------------------------------------------------------+
|  HOUSEHOLD OF 4 (2 ADULTS, 2 CHILDREN) · HOWARD COUNTY, MD           |
|  Applicant Scenarios                                       [ Close ] |
+----------------------------------------------------------------------+
|                                                                      |
|  APPLICANT MODE                                                      |
|  +--------------------+--------------------+--------------------+    |
|  |  ██ Joint ████████ |      Adult 1       |      Adult 2       |    |
|  |  ██ Both Adults ██ |    Single Loan     |    Single Loan     |    |
|  +--------------------+--------------------+--------------------+    |
|                                                                      |
|  QUALIFYING / HOUSEHOLD INCOME                     [~71% HUD AMI]    |
|  $95,000 / yr                                                        |
|  $90k ●=================(O)====================● $100k               |
|       $90,000           $95,000          $100,000                    |
|                                                                      |
|  ┌────────────────────────────────────────────────────────────────┐  |
|  │ Verdict: Joint maximizes total mortgage buying power, while    │  |
|  │ keeping household income under Howard County MIHU & MMP caps   │  |
|  │ — provided both adults maintain a 640+ middle FICO score.      │  |
|  └────────────────────────────────────────────────────────────────┘  |
|                                                                      |
|  +------------------------------+  +------------------------------+  |
|  | ASSISTANCE RANGE (MIN–MAX)   |  | ESTIMATED MAX BUYING POWER   |  |
|  | $15,000 – $45,000            |  | $385,000                     |  |
|  | Grants + 0% Deferred Loans   |  | Mortgage + DPA Stack         |  |
|  +------------------------------+  +------------------------------+  |
|                                                                      |
|  CRITICAL LENDER & GRANT RULES                                       |
|  • Credit Score Rule: Joint loans use the LOWER middle FICO score    |
|    of the two adults. Switching to Adult 1 or Adult 2 isolates a     |
|    sub-640 credit profile off the mortgage note.                     |
|  • Income Cap Rule: County compliance programs (MIHU/SDLP) count     |
|    ALL household adults even on a single-borrower loan, whereas      |
|    lender DTI & certain MMP tiers evaluate loan applicants only.     |
|                                                                      |
|  PROGRAM QUALIFICATION AT $95,000 (FAMILY OF 4)                      |
|  +----------------------------------------------------------------+  |
|  | ✓ HoCo MIHU          [County]  [All-Adult Cap]  Reduced-Price  |  |
|  | ✓ HoCo SDLP          [County]  [All-Adult Cap]  Up to $40,000  |  |
|  | ✓ MMP 1st Time Adv.  [State]   [Borrower/Cap]   $6,000–5% DPA  |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  PROS                              CONS                              |
|  + Combines both incomes for DTI   − Uses lower middle credit score  |
|  + Qualifies for higher loan cap   − Both spouses' debts count in DTI|
|                                                                      |
|  [ Close ]                                               [  Apply  ] |
+----------------------------------------------------------------------+
```

#### Data-Binding & Dynamic Evaluation Rules
1. **Slide-Over Presentation:**
   * Opens from any view (`Checklist` or `Roadmap`) via the top-bar `Scenarios` button as a right-aligned pure `#FFFFFF` drawer (`w-full max-w-2xl fixed inset-y-0 right-0 z-50 border-l border-[#E5E7EB] p-6 sm:p-8 overflow-y-auto`).
2. **3-Way Segmented Applicant Toggle (`household_profile_defaults.supported_applicant_modes`):**
   * Maps strictly to `"joint_both_adults"`, `"single_adult_1"`, and `"single_adult_2"`.
   * Active tab uses `#111827` background with `#FFFFFF` bold text; inactive tabs rest on `#F9FAFB` with `#4B5563` text.
3. **`$90,000 – $100,000` Income Slider:**
   * `min={household_profile_defaults.income_range_min_usd}` (`90000`), `max={household_profile_defaults.income_range_max_usd}` (`100000`), `step={household_profile_defaults.income_slider_step_usd}` (`1000`).
   * Displays live `% AMI` pill when `meta.hud_4_person_ami_usd` is present: `Math.round((sliderIncome / meta.hud_4_person_ami_usd) * 100) + '% HUD AMI'`.
   * Moving the slider or switching the applicant toggle dynamically recomputes via `eligibilityEngine.ts` (or selects/interpolates the matching `what_if_scenarios[]` model) with zero layout shift (`tabular-nums`).
4. **Program Qualification Table (`programs[]`):**
   * Renders every program in `programs[]` with:
     * Qualification status badge (`✓ Qualifies` in `#047857`/`#ECFDF5` vs `Conditional` in `#B45309`/`#FFFBEB` vs `✕ Over Cap` in `#4B5563`/`#F9FAFB`).
     * Income-counting rule tag (`eligibility.income_counting_rule`: `"All Adults Counted"` vs `"Loan Applicants Only"` vs `"Tax Return AGI"`).
     * Benefit range (`benefit_range.min_usd` – `benefit_range.max_usd` or `benefit_type` label) and `min_credit_score` badge (`640+ FICO`).
5. **Commit Action (`Apply`):**
   * Clicking `Apply` saves the active `applicant_mode` and `assumed_income_usd` to `localStorage`, updates dynamic checklist step visibility (`step.applies_to_applicant_mode`: `"all"`, `"joint_only"`, `"single_only"`), and closes the drawer.

---

### 5.4 Interactive Swimlane Diagram (`Roadmap` View)

#### Desktop Wireframe Blueprint
```text
+--------------------------------------------------------------------------------------------------+
| Roadmap · Countdown to Jan 31 Enrollment                     [✓ Done ● Ready 🔒 Locked] [Critical]|
+--------------------+------------------+------------------+------------------+--------------------+
| TRACK / OWNER      | T-35d+ (Dec)     | T-21d (Jan 10)   | T-10d (Jan 21)   | ★ JAN 31 GATE      |
| (Sticky Left Col)  |                  |        ┆         |        ┆         | (2px #B91C1C Line) |
+--------------------+------------------+--------┆---------+--------┆---------+--------------------+
| █ Credit & Docs    | +--------------+ |        ┆         |        ┆         |                    |
| █ [👤 Homebuyer]   | | ✓ Jan 05     |─┼────────┼───────┐ |        ┆         |                    |
| █ 2/3 Done         | | Pull Credit  | |        ┆       │ |        ┆         |                    |
|                    | +--------------+ |        ┆       │ |        ┆         |                    |
|                    | +--------------+ |        ┆       │ |        ┆         |                    |
|                    | | ● Jan 08     |─┼───┐    ┆       │ |        ┆         |                    |
|                    | | Gather Taxes | |   │    ┆       │ |        ┆         |                    |
|                    | +--------------+ |   │    ┆       │ |        ┆         |                    |
+--------------------+------------------+---│----┆-------│-+--------┆---------+--------------------+
| █ HUD Counseling   |                  |   │ +──┴─────────┴─+      ┆         |                    |
| █ [🎓 Counselor]   |                  |   └►| ● Jan 14     |──────┼───────┐ |                    |
| █ 0/2 Done         |                  |     | Enroll Class |      ┆       │ |                    |
|                    |                  |     | [Enroll] [C] |      ┆       │ |                    |
|                    |                  |     +--------------+      ┆       │ |                    |
+--------------------+------------------+------------------┆--------┆-------│-+--------------------+
| █ Pre-Approval     |                  |                  ┆ +──────┴───────┴─+                    |
| █ [🏛 Lender]      |                  |                  ┆ | 🔒 Jan 22      |───┐                |
| █ 0/2 Done         |                  |                  ┆ | MMP Preapprove |   │                |
|                    |                  |                  ┆ | [🔒 Unlock]    |   │                |
|                    |                  |                  ┆ +----------------+   │                |
+--------------------+------------------+------------------┆------------------+-──│────────────────+
| █ County Grants    |                  |                  ┆                  | +-▼--------------+ |
| █ [🏢 HoCo DHCD]   |                  |                  ┆                  | | 🔒 Jan 29  [C] | |
| █ 0/2 Done         |                  |                  ┆                  | | Submit MIHU    | |
|                    |                  |                  ┆                  | | [🔒 Unlock]    | |
|                    |                  |                  ┆                  | +----------------+ |
+--------------------+------------------+------------------+------------------+--------------------+
  ([C] = Critical Path badge · Solid Green Edge = Satisfied · Dashed Gray/Red Edge = Pending/Critical)
```

#### Swimlane Engineering Specifications (For `@SwimlaneEngineer`)
1. **Direct Mapping to `swimlane_config`:**
   * **Rows (`swimlane_config.lanes[]`):** Render one horizontal track per lane in exact array order.
   * **Sticky Left Header (`220px` desktop / `136px` mobile):** `position: sticky; left: 0; z-index: 20; background: #FFFFFF; border-right: 1px solid #E5E7EB;`. Displays a `4px` left accent bar in `lane.color_accent_hex`, `lane.label`, the `lane.owner_role` icon + badge in `lane.color_accent_hex`, and live `{completed}/{total}` lane counter.
   * **Reverse-Engineered Timeline Axis (Top Sticky Row):** Maps `step.timeline.due_days_before_deadline` horizontally from left (earliest start, e.g., `T-45d`) to right (`T-0 = meta.target_enrollment_deadline`, **Jan 31**).
   * **Milestones (`swimlane_config.milestones[]`):** Plotted at `milestone.target_date` as full-height vertical guide lines. Standard milestones use `1px dashed #D1D5DB`. Quarterly gates (`is_quarterly_gate: true`) use `2px solid #B91C1C` (turning `#047857` when all `milestone.required_step_ids` are completed) with a top flag pill `★ {milestone.label} · {MMM DD}`.
2. **Node Anatomy (`224px` width × `min-h-[92px]`, `rounded-xl`, `bg-[#FFFFFF]`):**
   * **Completed State:** `border: 1.5px solid #047857`, `4px` left rail `#047857`, `✓` Emerald check, due date, `step.title` in `#111827`, pill `Done`.
   * **Ready / Active State (Unlocked, Incomplete):** `border: 2px solid #111827`, `4px` left rail `lane.color_accent_hex`, subtle `0 2px 6px rgba(17,24,39,0.06)` elevation, `●` active indicator, due date, `step.title` in `#111827`, mini action pill `[step.one_word_action]` (e.g., `Enroll`, `Check`), and `⇈` icon if `is_parallelizable === true`.
   * **Locked State (Unmet `depends_on`):** `border: 1.5px dashed #D1D5DB`, hover `bg-[#F9FAFB] border-solid border-[#4B5563]`, `🔒` icon in `#4B5563`, `step.title` in `#4B5563` (**100% opacity, 7.56:1 contrast**), `[🔒 Unlock]` badge.
   * **Critical Path Indicator (`swimlane_config.critical_path_step_ids`):** Incomplete nodes on the critical path display a compact `Critical` pill (`bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-[11px] font-bold uppercase`). When the top-bar `Critical` 1-word filter toggle is active, non-critical completed/parallel nodes gently dim border contrast while critical path nodes and edges remain high-contrast.
3. **SVG Dependency Connectors (`step.depends_on[]` -> `step.step_id`):**
   * Orthogonal rounded-corner SVG paths (`border-radius: 8px` elbows) with directional arrowheads (`6px × 6px`) entering the left edge of dependent nodes from the right edge of prerequisite nodes:
     * Prerequisite complete: `stroke="#047857"`, `stroke-width="1.75"`, solid.
     * Both nodes on `critical_path_step_ids` (incomplete): `stroke="#B91C1C"`, `stroke-width="2"`, solid.
     * Standard pending dependency: `stroke="#9CA3AF"`, `stroke-width="1.5"`, `stroke-dasharray="4 4"`.
     * **Hover Lineage Spotlight:** Hovering or focusing any node highlights its immediate incoming (`depends_on`) and outgoing edges in `#111827` (`stroke-width="2.25"`).
4. **Click-to-Jump & Click-to-Unlock Interactions:**
   * **Clicking an Unlocked or Completed Node:** Sets active step to `step.step_id` and switches view to `Checklist` (Focused Single-Step Workspace) scrolled to top.
   * **Clicking a Locked Node:** Opens the **Locked-Step Explainer Modal** directly over the `Roadmap` canvas without losing scroll position. Clicking a ready prerequisite or `Unlock` inside that modal jumps straight into the `Checklist` workspace for that prerequisite.
5. **Responsive Mobile Behavior (`< 768px`):**
   * Horizontal scroll container (`overflow-x-auto overscroll-x-contain`) keeps sticky compact lane headers (`w-[136px]`) visible on the left, with smooth touch panning and `min-h-[88px]` tap-friendly nodes.

---

## 6. Tailwind CSS & CSS Custom Property Reference

`@FrontendBuilder` and `@SwimlaneEngineer` must copy these exact tokens into `src/index.css` (or `tailwind.config.ts`) so both parallel Phase 3 tracks render with zero visual drift:

```css
/* src/index.css */
@layer base {
  :root {
    /* Pure White Canvas Mandate */
    --bg-canvas: #FFFFFF;
    --bg-subtle: #F9FAFB;
    --bg-backdrop: rgba(17, 24, 39, 0.40);

    /* High-Contrast Typography */
    --ink-primary: #111827;
    --ink-secondary: #374151;
    --ink-muted: #4B5563;
    --ink-subtle: #6B7280;

    /* Structural Hairlines & Focus */
    --border-hairline: #E5E7EB;
    --border-locked: #D1D5DB;
    --border-active: #111827;
    --ring-focus: #1D4ED8;

    /* Semantic Status Tokens */
    --status-done-ink: #047857;
    --status-done-bg: #ECFDF5;
    --status-done-border: #A7F3D0;

    --status-ready-ink: #1D4ED8;
    --status-ready-bg: #EFF6FF;
    --status-ready-border: #BFDBFE;

    --status-parallel-ink: #0F766E;
    --status-parallel-bg: #F0FDFA;
    --status-parallel-border: #99F6E4;

    --status-warn-ink: #B45309;
    --status-warn-bg: #FFFBEB;
    --status-warn-border: #FDE68A;

    --status-critical-ink: #B91C1C;
    --status-critical-bg: #FEF2F2;
    --status-critical-border: #FECACA;

    /* Canonical swimlane_config.lanes[].owner_role Accents */
    --lane-homebuyer: #1D4ED8;
    --lane-counselor: #0F766E;
    --lane-lender: #6D28D9;
    --lane-hoco-dhcd: #9A3412;
    --lane-md-mmp: #9F1239;
    --lane-realtor-title: #3F6212;
  }

  html,
  body,
  #root {
    background-color: #FFFFFF;
    color: #111827;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
    -webkit-font-smoothing: antialiased;
  }
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}
```

---

## 7. Zero-Login Persistence Footer, Motion & Accessibility

1. **Quiet `localStorage` Utility Footer:**
   * Because the app requires zero account creation and persists locally, place a whisper-quiet utility bar at the bottom of the page (`max-w-6xl mx-auto px-6 py-8 border-t border-[#E5E7EB] flex items-center justify-between text-sm text-[#4B5563] bg-[#FFFFFF]`):
   * Left: `Progress saved automatically in this browser · Verified for Howard County, MD`
   * Right: Three crisp 1-word secondary text-buttons (`min-h-[36px] px-3 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[#111827] font-medium`): `Export` · `Import` · `Reset` (`Reset` opens a clean 2-button confirmation modal: `Close` / `Reset`).
2. **Motion & `prefers-reduced-motion`:**
   * Transitions stay fast and functional (`150ms–250ms ease-out` for drawer slide, accordion height, and `%` ring stroke). No bouncing, confetti, or decorative animation. Respect `@media (prefers-reduced-motion: reduce)` by disabling transforms and smooth-scroll animations.
3. **Keyboard & Screen-Reader Standards:**
   * Every Swimlane node and Checklist row renders as an interactive `<button>` (never a non-focusable `<div>`), announcing status clearly via `aria-label` (e.g., `"Locked step: Apply for MIHU Certificate. Due January 26. Activate to view unlock prerequisites."`).

---

## 8. Phase 4 `@NewbieAuditor` UI Verification Checklist

`@NewbieAuditor` must reject any build in Phase 4 that violates any item below:

| # | Audit Criterion | Pass Condition | Automatic Fail Condition |
| :--- | :--- | :--- | :--- |
| **1** | **Pure `#FFFFFF` Canvas** | `body`, main workspace, modals, drawer, and swimlane background compute to `rgb(255, 255, 255)`. | Gray page canvas (`bg-gray-50`/`bg-slate-100`) or full-card pastel fills. |
| **2** | **1-Word Primary Buttons** | Every primary CTA and view tab contains strictly 1 English word (`^[A-Za-z]+$`, plus optional symbol icon). | Multi-word buttons like *"Mark Complete"*, *"Next Step"*, *"See Roadmap"*, *"Unlock Step"*. |
| **3** | **Zero Dead Locked Steps** | Clicking **every** locked step in both `Checklist` and `Roadmap` opens the Locked-Step Explainer Modal with `unlock_instructions`, clickable `depends_on` jump links, and `required_documents`. | Locked step uses `disabled`, `pointer-events-none`, does nothing on click, or lacks clickable jump links to prerequisites. |
| **4** | **Minimal Screen Density** | Main `Checklist` workspace focuses on 1 active step with `how_to_complete` and `required_documents` neatly organized in progressive-disclosure accordions. | Dumping all steps' micro-instructions and document lists expanded simultaneously on one long cluttered page. |
| **5** | **Large Scannable Type & Contrast** | Step headline `>= 28px`, summary `>= 17px`, body `>= 16px`, clickable rows `>= 52px` tall, all text `>= 4.5:1` contrast (`#111827` / `#374151` / `#4B5563`). | Body instructions `< 16px`, faded `opacity-40` locked text, or unreadable `#9CA3AF` copy. |
| **6** | **What-If Scenario Accuracy** | `Scenarios` drawer cleanly compares `joint_both_adults`, `single_adult_1`, and `single_adult_2` across `$90k–$100k` with credit score rule & income-counting rule callouts. | Missing `$90k–$100k` slider, missing lower-middle credit score reminder, or non-updating assistance summary. |
| **7** | **Swimlane Schema Fidelity** | `Roadmap` renders all `swimlane_config.lanes` using exact `owner_role` hex tokens, `milestones` leading to **Jan 31**, `critical_path_step_ids` badges, and dependency arrows. | Static non-clickable diagram, missing Jan 31 countdown dates, or mismatched lane colors. |


---

## 8. User-Approved Gate 1 UI/UX Directives (Mandatory Frontend Specifications)

### 8.1 Guided Transition Screen (Between Steps)
* **Trigger:** Displayed whenever the user marks a step `Done` or clicks `Next` to advance to the next step.
* **Canvas & Layout:** Centered single-focus cardless layout (`max-w-2xl mx-auto min-h-[60vh] flex flex-col items-center justify-center text-center px-6`) on a pure `#FFFFFF` canvas with zero peripheral clutter.
* **Typography:** `24px` (mobile) to `30px–32px` (desktop), `font-medium` / `leading-[1.45]`, `#111827`, with bold emphasis on step titles.
* **Dynamic Copy Template:**
  > *"Great! Now that we completed **[Previous Step Title]**, let's move on to the next task. Next up is **[Next Step Title]**, which requires you to **[brief requirement / plain_english_summary]**. Click the button below to start."*
* **Action Control:** Single centered Soft Light-Green 3D Primary CTA button labeled `Start` (or the next step's `one_word_action`), transitioning gently (`ease-in-out`) into the next step workspace.

### 8.2 Soft Fading Checklist & Description (with `Replay` Button)
* **Fade-In:** On entering a step (or clicking `Replay`), the step's brief description (`plain_english_summary`) and interactive mini-checklist (`how_to_complete`) fade in smoothly over **`0.8s ease-in-out`**.
* **Calm Auto-Fade (`~8–10s`):** After **`9 seconds`** of idle display, the description and mini-checklist softly fade out (`0.8s ease-in-out`) so the workspace remains serene and uncluttered.
* **Hover & Interaction Pause:** Hovering (`onMouseEnter`), focusing (`onFocus`), or clicking/checking items inside the checklist container **automatically pauses** the fade-out timer (`Paused` indicator optional/subtle) so content never disappears mid-read.
* **Replay Trigger:** Once faded out, replace the block with a clean, centered one-word secondary/tactile button (`Replay`) that smoothly fades the description and mini-checklist back in (`0.8s ease-in-out`) anytime.

### 8.3 Soft Light-Green 3D Button Aesthetic & Motion
* **Palette:** Fill `#A5D6A7` (hover `#81C784`), high-contrast dark forest-green ink `#1B4332` (**8.14:1 AAA**), tactile bottom edge `border-bottom: 4px solid #66BB6A`, top/side `1px solid #81C784`, soft elevation `0 4px 12px rgba(102, 187, 106, 0.22)`, rounded corners (`14px` / `rounded-2xl`).
* **Press Physics:** Smooth `transform: translateY(2px)` press-down animation on `:active` paired with gentle `ease-in-out` transitions across all views, modals, drawers, and fades.
