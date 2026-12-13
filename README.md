# HoCo First-Home Navigator

An Apple-inspired minimalist (`#FFFFFF` / `#F5F5F7`) web application guiding first-time homebuyers in **Howard County, Maryland** (Family of 4 | `$90,000–$100,000` household income) through 100% of the homebuying and county/state grant-qualification process, reverse-calibrated to hit the **January 31, 2027** Q1 open-enrollment deadline (Friday, **January 29, 2027** final county business day).

---

## Core Capabilities

1. **Instant Guest Mode + Multi-User Cross-Device Cloud Sync:**
   - **Zero Login Wall ("Continue as Guest"):** Anyone with the link can start checking off steps and testing What-If scenarios immediately on their local device (`localStorage`).
   - **Multi-User Accounts (`Sign In` Pill):** Supports **Continue with Google**, **Email Magic Link**, and **Email + Password** via Supabase Auth so individual buyers (or spouses sharing an account) can sign in from any phone or laptop.
   - **Seamless Guest-to-Cloud Migration & Resume:** Signing in automatically merges any existing Guest checklist completions, income slider values, and Single-vs-Joint settings into the user's cloud profile and greets returning users with *"Welcome back — picking up at [Current Step Title]."*
   - **Strict Row-Level Security (RLS):** Every user's record in `public.user_progress` (`user_id`, `completed_step_ids`, `active_step_id`, `household_income`, `applicant_mode`, `updated_at`) is isolated at the PostgreSQL engine level (`(select auth.uid()) = user_id`).
2. **Strict Contract-Validated Howard County & Maryland Dataset (`data/programs_research.json`):**
   - Validated strictly against `docs/data_contract.schema.json` (JSON Schema Draft 2020-12).
   - Covers **Howard County MIHU** (`$55,000–$117,586` 4-person cap, quarterly January/April/July/October enrollment), **Howard County SDLP HomeStarter** (up to `$40,000` deferred loan, `<= $106,800` 4-person cap), **Maryland Mortgage Program (MMP)** (*1st Time Advantage Direct*, *$6,000 DPA*, *3%–5% DPA*, *Flex*, *Partner Match*, *SmartBuy 3.0*, *HomeStart*), and **Fannie Mae HomeReady / Freddie Mac Home Possible + `$2,500` VLIP Grant**.
3. **"What-If" Applicant Scenario Switcher (`What-If`):**
   - iOS-style sliding segmented pill comparing **Joint (`joint_both_adults`)** vs. **Single Adult 1 (`single_adult_1`)** vs. **Single Adult 2 (`single_adult_2`)** across `$90,000–$100,000` (`$62,000 / $33,000` default split).
   - Models `all_household_adults_regardless_of_loan` vs. `loan_applicants_only` (`$2,500` VLIP grant unlock when solo borrower `<= $67,000`), Classic Mortgage FICO 2/4/5 lowest-middle-score vs. single-middle-score credit shielding, `720+` SmartBuy 3.0 student debt forgiveness, back-end DTI, and maximum purchasing power.
4. **Apple-Inspired Minimalist UX & Interactive 6-Lane Swimlane (`Roadmap`):**
   - Sticky `56px` frosted-glass navbar (`Steps` | `Roadmap` | `What-If` + animated bottom progress bar + `Sign In` / `Synced` account pill).
   - Centered `760px` workspace with `36px–48px` SF Pro headlines, `20px–24px` guidance text, soft light-green 3D tactile primary buttons, Guided Transition screens, `0.8s` / `9s` hover-pausable Fading Checklist (`Replay`), frosted-glass Locked-Step sheet, and smooth cubic-Bezier curved SVG Swimlane Diagram.

---

## Local Development

```bash
npm install
npm run dev
```

*(Note: If `.env.local` is omitted, the app runs seamlessly in **Continue as Guest (Local Device)** mode out of the box.)*

---

## Setting Up Multi-User Auth & Cross-Device Cloud Sync (Supabase)

### 1. Create Database Table & Row-Level Security Policies
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   - This creates `public.user_progress` (`user_id`, `completed_step_ids`, `active_step_id`, `household_income`, `applicant_mode`, `household_inputs`, `checked_micro_steps`, `checked_documents`, `schema_version`, `updated_at`) and enforces strict Row-Level Security (`force row level security` + `(select auth.uid()) = user_id` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`).

### 2. Enable Email & Google Authentication Providers
1. In Supabase Dashboard → **Authentication → Providers**:
   - **Email:** Enabled by default (supports both **Email Magic Link / OTP** and **Email + Password**).
   - **Google:** Toggle **Enable Sign in with Google** and paste your Google Cloud OAuth Client ID and Client Secret (set Google's Authorized Redirect URI to `https://<your-project-ref>.supabase.co/auth/v1/callback`).
2. In Supabase Dashboard → **Authentication → URL Configuration**:
   - Set **Site URL** to your production URL (e.g., `https://your-app.vercel.app`) and add `http://localhost:5173` (and your production URL) under **Redirect URLs**.

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` for local development (and add the same two variables in **Vercel / Netlify → Project Settings → Environment Variables**):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
```

*(Security Note: Only use your public `anon` / publishable key in `VITE_SUPABASE_ANON_KEY` — never place a `service_role` secret key in frontend environment variables, as `service_role` bypasses Row-Level Security.)*

---

## One-Click Public Deployment (Vercel / Netlify / Cloudflare Pages)

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` *(optional if running Guest-only; required for cross-device account sync)*
