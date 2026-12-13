/**
 * HoCo First-Home Navigator — Strict Data Contract & Runtime State Types
 *
 * Mirrors `docs/data_contract.schema.json` (Draft 2020-12) 1-to-1 without modification,
 * and defines strongly typed interfaces for the DAG roadmap engine, Guided Transitions,
 * progress tracking, persistence, and the Howard County / Maryland eligibility engine.
 */

// ============================================================================
// 1. JSON Schema Enum Types (`docs/data_contract.schema.json`)
// ============================================================================

export type ApplicantMode =
  | 'joint_both_adults'
  | 'single_adult_1'
  | 'single_adult_2';

export type AppliesToApplicantMode =
  | 'all'
  | 'joint_only'
  | 'single_only';

export type SwimlaneOwnerRole =
  | 'Homebuyer'
  | 'Housing Counselor'
  | 'Lender'
  | 'Howard County DHCD'
  | 'Maryland MMP / State'
  | 'Realtor & Title';

export type ProgramJurisdiction =
  | 'Howard County'
  | 'Maryland State'
  | 'Federal'
  | 'Employer/Local';

export type ProgramBenefitType =
  | 'grant'
  | 'deferred_loan'
  | 'forgivable_loan'
  | 'below_market_mortgage'
  | 'reduced_purchase_price_unit'
  | 'tax_credit'
  | 'student_loan_payoff';

export type IncomeCountingRule =
  | 'all_household_adults_regardless_of_loan'
  | 'loan_applicants_only'
  | 'tax_return_household_agi';

export type CreditScoreEvaluationRule =
  | 'lowest_middle_score_of_applicants'
  | 'single_applicant_middle_score'
  | 'lender_discretion';

export type EnrollmentScheduleType =
  | 'quarterly_window'
  | 'rolling_first_come'
  | 'annual_lottery'
  | 'waitlist';

// ============================================================================
// 2. JSON Schema Core Object Interfaces (`docs/data_contract.schema.json`)
// ============================================================================

export interface MetaInfo {
  schema_version: string;
  last_verified_date: string;
  jurisdiction_county: 'Howard County';
  jurisdiction_state: 'Maryland';
  /** Hard end-of-January target date (e.g., `2027-01-31`) anchoring reverse-calculated timelines. */
  target_enrollment_deadline: string;
  currency: 'USD';
  hud_ami_reference_year?: number;
  /** 100% HUD Area Median Income for a 4-person household in Baltimore-Columbia-Towson MSA (`134000`). */
  hud_4_person_ami_usd?: number;
}

export interface HouseholdProfileDefaults {
  household_size: 4;
  adults_count: 2;
  children_count: 2;
  income_range_min_usd: number;
  income_range_max_usd: number;
  income_slider_step_usd?: number;
  supported_applicant_modes: ApplicantMode[];
}

export interface ProgramBenefitRange {
  min_usd: number;
  max_usd: number;
  percent_of_purchase_price?: number | null;
  interest_rate_percent?: number | null;
  repayment_terms: string;
  calculation_notes?: string;
}

export interface ProgramEligibility {
  household_size_4_income_min_usd: number | null;
  household_size_4_income_max_usd: number;
  ami_percent_cap?: number | null;
  income_counting_rule: IncomeCountingRule;
  min_credit_score: number;
  credit_score_evaluation_rule: CreditScoreEvaluationRule;
  max_dti_percent?: number | null;
  max_purchase_price_usd?: number | null;
  first_time_buyer_required: boolean;
  homebuyer_education_required: boolean;
  approved_counseling_agencies?: string[];
  hoco_live_or_work_requirement?: boolean;
  minimum_borrower_contribution_usd?: number | null;
}

export interface ProgramStackingRules {
  stackable_with: string[];
  mutually_exclusive_with: string[];
  notes: string;
}

export interface ProgramEnrollmentSchedule {
  schedule_type: EnrollmentScheduleType;
  quarterly_open_months?: string[];
  next_open_date?: string | null;
  application_cutoff_date?: string | null;
  notes: string;
}

export interface Program {
  program_id: string;
  name: string;
  short_name: string;
  jurisdiction: ProgramJurisdiction;
  administering_agency: string;
  benefit_type: ProgramBenefitType;
  benefit_range: ProgramBenefitRange;
  eligibility: ProgramEligibility;
  stacking_rules: ProgramStackingRules;
  enrollment_schedule: ProgramEnrollmentSchedule;
  required_step_ids: string[];
  official_url: string;
  source_notes?: string;
}

export interface WhatIfBenefitSummary {
  min_total_assistance_usd: number;
  max_total_assistance_usd: number;
  estimated_max_buying_power_usd?: number | null;
}

export interface WhatIfScenario {
  scenario_id: string;
  title: string;
  applicant_mode: ApplicantMode;
  assumed_income_usd: number;
  assumed_credit_score_note?: string;
  eligible_program_ids: string[];
  benefit_summary: WhatIfBenefitSummary;
  pros: string[];
  cons: string[];
  plain_english_verdict: string;
}

export interface Phase {
  phase_id: string;
  order: number;
  title: string;
  button_label: string;
  target_start_days_before_deadline: number;
  target_end_days_before_deadline: number;
  short_summary: string;
}

export interface HowToMicroStep {
  instruction: string;
  resource_label?: string | null;
  resource_url?: string | null;
  tip?: string | null;
}

export interface RequiredDocument {
  document_name: string;
  how_to_get_it: string;
  official_url?: string | null;
  cost_usd?: number | null;
}

export interface StepTimeline {
  due_days_before_deadline: number;
  estimated_duration_days: number;
  is_hard_deadline: boolean;
  deadline_note?: string | null;
}

export interface Step {
  step_id: string;
  phase_id: string;
  lane_id: string;
  order_in_phase: number;
  title: string;
  one_word_action: string;
  plain_english_summary: string;
  is_parallelizable: boolean;
  depends_on: string[];
  unlock_instructions: string;
  how_to_complete: HowToMicroStep[];
  required_documents: RequiredDocument[];
  timeline: StepTimeline;
  applies_to_programs: string[];
  applies_to_applicant_mode: AppliesToApplicantMode;
  completion_criteria: string;
}

export interface SwimlaneLane {
  lane_id: string;
  label: string;
  owner_role: SwimlaneOwnerRole;
  color_accent_hex: string;
}

export interface SwimlaneMilestone {
  milestone_id: string;
  label: string;
  target_date: string;
  is_quarterly_gate?: boolean;
  required_step_ids: string[];
}

export interface SwimlaneConfig {
  lanes: SwimlaneLane[];
  milestones: SwimlaneMilestone[];
  critical_path_step_ids: string[];
}

export interface DataContract {
  meta: MetaInfo;
  household_profile_defaults: HouseholdProfileDefaults;
  programs: Program[];
  what_if_scenarios: WhatIfScenario[];
  phases: Phase[];
  steps: Step[];
  swimlane_config: SwimlaneConfig;
}

// ============================================================================
// 3. Roadmap DAG, Timeline, Progress & Guided Transition Runtime Types
// ============================================================================

export type StepStatus = 'completed' | 'unlocked' | 'locked';

export interface DagValidationResult {
  isValid: boolean;
  hasCycle: boolean;
  cyclePaths: string[][];
  missingDependencyRefs: Array<{
    stepId: string;
    missingPrerequisiteId: string;
  }>;
  missingPhaseRefs: string[];
  missingLaneRefs: string[];
  topologicalOrder: string[];
}

export interface StepCalendarDates {
  /** ISO `YYYY-MM-DD` target completion date (e.g., `2027-01-29`). */
  dueDateIso: string;
  /** Compact month + day label (e.g., `Jan 29`). */
  dueDateShort: string;
  /** Full weekday + date label (e.g., `Fri, Jan 29, 2027`). */
  dueDateFull: string;
  /** Alias of `dueDateShort` for display pills (`Jan 29`). */
  dueDateFormatted: string;
  /** ISO `YYYY-MM-DD` practical start date (`dueDate - estimated_duration_days`). */
  recommendedStartDateIso: string;
  /** Compact month + day label for practical start date (e.g., `Jan 25`). */
  recommendedStartShort: string;
  /** Alias of `recommendedStartDateIso` (`YYYY-MM-DD`). */
  startDateIso: string;
  /** Days before `meta.target_enrollment_deadline` (`step.timeline.due_days_before_deadline`). */
  daysBeforeDeadline: number;
  /** True when `step_id` is included in `swimlane_config.critical_path_step_ids`. */
  isCriticalPath: boolean;
  /** True when `step.timeline.is_hard_deadline` is true. */
  isHardDeadline: boolean;
  /** True when due within 7 days of the January 31 enrollment deadline (`daysBeforeDeadline <= 7`). */
  isApproachingWindow: boolean;
  /** Pre-formatted metadata badge text matching design system §5.1 (e.g. `Target: Jan 29 · 2d before Jan 31 · Hard Cutoff`). */
  targetBadgeLabel: string;
}

export interface PrerequisiteStatusEntry {
  step: Step;
  status: StepStatus;
}

export interface ComputedStepNode extends Step, StepCalendarDates {
  /** Reference to the canonical underlying `Step` record. */
  step: Step;
  status: StepStatus;
  phase: Phase;
  lane: SwimlaneLane;
  /** Direct prerequisites from `step.depends_on` that are not yet completed. */
  unmetPrerequisites: Step[];
  /** All direct prerequisites from `step.depends_on` paired with their live status. */
  allPrerequisites: PrerequisiteStatusEntry[];
  /**
   * Earliest unfinished ancestor step that is currently `'unlocked'` (immediately actionable),
   * used by the Lock Modal primary `Unlock` CTA to jump straight to a ready task.
   */
  earliestReadyPrerequisite: Step | null;
}

export interface ProgressSummary {
  completed: number;
  total: number;
  /** Rounded integer `0`–`100` (`Math.round((completed / total) * 100)`). */
  percent: number;
}

export interface PhaseProgressSummary extends ProgressSummary {
  phaseId: string;
  title: string;
  buttonLabel: string;
  order: number;
}

export interface GuidedTransitionCopy {
  previousStep: Step | null;
  nextStep: Step;
  previousStepTitle: string | null;
  nextStepTitle: string;
  /** Lowercase-normalized infinitive clause following `"which requires you to "`. */
  briefRequirement: string;
  /** `"Great! Now that we completed "` (or welcome lead-in when `previousStep` is `null`). */
  openingText: string;
  /** `", let's move on to the next task. Next up is "` (or `"First up is "` when `previousStep` is `null`). */
  bridgeText: string;
  /** `", which requires you to "` */
  requirementPrefix: string;
  /** `". Click the button below to start."` */
  closingText: string;
  /** Complete plain-English Guided Transition paragraph matching the user-approved template. */
  fullText: string;
  /** Canonical 1-word CTA label (`Start`). */
  ctaLabel: 'Start';
  /** The next step's schema `one_word_action` (e.g., `Verify`, `Gather`, `Enroll`). */
  nextStepActionLabel: string;
}

// ============================================================================
// 4. Howard County & Maryland Eligibility Calculator Types
// ============================================================================

export interface HouseholdInputs {
  /** Adult 1 gross annual income in USD (default: `$62,000`). */
  adult1IncomeUsd: number;
  /** Adult 2 gross annual income in USD (default: `$33,000`; combined default = `$95,000`). */
  adult2IncomeUsd: number;
  /** Adult 1 Classic Mortgage FICO (2/4/5) middle score (`300`–`850`, default: `725`). */
  adult1MiddleFico: number;
  /** Adult 2 Classic Mortgage FICO (2/4/5) middle score (`300`–`850`, default: `655`). */
  adult2MiddleFico: number;
  /** Adult 1 recurring monthly minimum debt payments in USD (car, cards, IDR student loan, etc.; default: `$350`). */
  adult1MonthlyDebtUsd: number;
  /** Adult 2 recurring monthly minimum debt payments in USD (default: `$400`). */
  adult2MonthlyDebtUsd: number;
  /** Adult 1 total remaining student loan payoff balance in USD (for SmartBuy 3.0 check; default: `$18,000`). */
  adult1StudentLoanUsd: number;
  /** Adult 2 total remaining student loan payoff balance in USD (default: `$0`). */
  adult2StudentLoanUsd: number;
  /** Selected mortgage application borrower structure. */
  applicantMode: ApplicantMode;
}

export type ProgramQualificationStatus =
  | 'eligible'
  | 'conditional'
  | 'ineligible';

export interface ProgramEvaluationResult {
  program: Program;
  programId: string;
  /** True when `status === 'eligible' || status === 'conditional'`. */
  isEligible: boolean;
  status: ProgramQualificationStatus;
  /** Actual income in USD tested against this program's cap based on `income_counting_rule`. */
  evaluatedIncomeUsd: number;
  /** Short human-readable badge for the income rule (`"All Household Adults"` vs `"Loan Applicants Only"`). */
  incomeRuleLabel: string;
  /** Actual middle FICO score tested against `program.eligibility.min_credit_score`. */
  evaluatedCreditScore: number;
  /** Short human-readable badge for the credit score rule. */
  creditRuleLabel: string;
  /** Estimated minimum dollar value for this household/scenario (`0` for rate-only first mortgages). */
  estimatedBenefitMinUsd: number;
  /** Estimated maximum dollar value for this household/scenario. */
  estimatedBenefitMaxUsd: number;
  /** True when benefit represents built-in below-market unit pricing (`hoco-mihu`) rather than cash/second-lien DPA. */
  isEquityPriceDiscount: boolean;
  /** Extra conditions when eligible/conditional (e.g. employer match required for Partner Match, lottery window for MIHU). */
  conditionalNotes: string[];
  /** Exact plain-English reasons why this program is blocked (empty array when eligible). */
  blockReasons: string[];
  /** Primary plain-English block explanation (`blockReasons[0] ?? null`). */
  primaryBlockReason: string | null;
}

export interface RecommendedLoanStack {
  stackId: string;
  label: string;
  firstMortgageProgramId: string;
  includedProgramIds: string[];
  /** Total stackable cash grants + deferred/forgivable subordinate loans in USD (excludes MIHU price discount). */
  estimatedAssistanceUsd: number;
  /** Non-repayable grant portion in USD (e.g., `$2,500` GSE VLIP grant). */
  includesFreeGrantUsd: number;
  /** Forgivable student loan payoff portion in USD (e.g., up to `$25,000` SmartBuy 3.0). */
  includesStudentLoanPayoffUsd: number;
  includesMihuEquityDiscount: boolean;
  summary: string;
}

export interface ScenarioEvaluationResult {
  applicantMode: ApplicantMode;
  modeLabel: string;
  /** Combined 4-person household gross income (`adult1IncomeUsd + adult2IncomeUsd`). */
  totalHouseholdIncomeUsd: number;
  /** Qualifying borrower income on the mortgage note (`adult1 + adult2`, `adult1`, or `adult2`). */
  loanQualifyingIncomeUsd: number;
  /** Household income as rounded `%` of 4-person Baltimore-Columbia-Towson HUD AMI (`$134,000`). */
  hudAmiPercent: number;
  /** Effective middle FICO score evaluated by mortgage underwriters in this mode. */
  evaluatedCreditScore: number;
  creditScoreRuleSummary: string;
  incomeCountingRuleSummary: string;
  /** Active monthly debt obligations counted on the mortgage application in USD/month. */
  activeMonthlyDebtUsd: number;
  /** Active student loan balance across borrowers on the mortgage note in USD. */
  activeStudentLoanUsd: number;
  /** Existing non-housing monthly debt divided by gross monthly qualifying income (`0`–`100`). */
  nonHousingDtiPercent: number;
  /** Estimated total back-end Debt-to-Income percentage (`PITI + HOA + active debts`) at max buying power. */
  estimatedBackEndDtiPercent: number;
  /** Estimated 30-year fixed primary mortgage interest rate percentage (`6.125`–`6.375`). */
  estimatedInterestRatePercent: number;
  /** Estimated maximum first-mortgage principal supported by qualifying income and debts. */
  estimatedMaxFirstMortgageUsd: number;
  /** Subordinate Howard County SDLP buying-power boost (`$40,000` HomeStarter, `$25,000` HomeSteader, or `$0`). */
  sdlpBuyingPowerBoostUsd: number;
  /** Additional `$2,500` GSE VLIP grant buying-power boost when borrower-only income `<= $67,000`. */
  vlipGrantBoostUsd: number;
  /** Total estimated maximum home purchase buying power (`firstMortgage + SDLP + VLIP`, rounded to nearest `$1,000`). */
  estimatedMaxBuyingPowerUsd: number;
  /** Baseline guaranteed cash/DPA assistance in USD across valid stacks. */
  minAssistanceUsd: number;
  /** Maximum stackable cash/loan assistance in USD across valid compatible stacks (excluding MIHU unit price discount). */
  maxAssistanceUsd: number;
  /** Whether household qualifies for Howard County MIHU (`$55,000`–`$117,586`, `620+` FICO). */
  mihuEligible: boolean;
  mihuEquityDiscountRangeUsd: { minUsd: number; maxUsd: number } | null;
  mihuEquityDiscountNote: string;
  /** Complete evaluation records for all 12 programs in `data/programs_research.json`. */
  programEvaluations: ProgramEvaluationResult[];
  eligiblePrograms: ProgramEvaluationResult[];
  blockedPrograms: ProgramEvaluationResult[];
  eligibleProgramIds: string[];
  recommendedStack: RecommendedLoanStack | null;
  alternativeStacks: RecommendedLoanStack[];
  pros: string[];
  cons: string[];
  plainEnglishVerdict: string;
}

export interface ApplicantModeComparisonResult {
  inputs: HouseholdInputs;
  recommendedMode: ApplicantMode;
  recommendedReason: string;
  byMode: Record<ApplicantMode, ScenarioEvaluationResult>;
  scenarios: ScenarioEvaluationResult[];
  tradeOffHighlights: string[];
}

// ============================================================================
// 5. Browser Persistence State Schema (`localStorage` Export / Import)
// ============================================================================

export interface PersistedNavigatorState {
  schemaVersion: string;
  activeStepId: string;
  completedStepIds: string[];
  checkedMicroStepsByStepId: Record<string, number[]>;
  checkedDocumentsByStepId: Record<string, number[]>;
  householdInputs: HouseholdInputs;
  updatedAtIso: string;
}
