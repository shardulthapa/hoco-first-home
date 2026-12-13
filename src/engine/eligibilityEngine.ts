/**
 * HoCo First-Home Navigator — Dynamic Howard County & Maryland Qualification Engine
 *
 * Evaluates all 12 programs in `data/programs_research.json` across Joint (`joint_both_adults`),
 * Single Adult 1 (`single_adult_1`), and Single Adult 2 (`single_adult_2`) modes, faithfully
 * enforcing `income_counting_rule`, `credit_score_evaluation_rule`, `min_credit_score`,
 * DTI impact, LTV-aware 30-year fixed buying power (+$40k SDLP / +$2.5k VLIP), valid program
 * stacking combinations, and plain-English trade-off verdicts.
 */

import { META, PROGRAMS } from '../data/roadmapGraph';
import type {
  ApplicantMode,
  ApplicantModeComparisonResult,
  HouseholdInputs,
  Program,
  ProgramEvaluationResult,
  ProgramQualificationStatus,
  RecommendedLoanStack,
  ScenarioEvaluationResult,
} from '../types/dataContract';

// ============================================================================
// 1. Canonical Default Household Profile (User-Approved Gate 1 Defaults)
// ============================================================================

export const DEFAULT_HOUSEHOLD_INPUTS: HouseholdInputs = {
  adult1IncomeUsd: 62000,
  adult2IncomeUsd: 33000,
  adult1MiddleFico: 725,
  adult2MiddleFico: 655,
  adult1MonthlyDebtUsd: 350,
  adult2MonthlyDebtUsd: 400,
  adult1StudentLoanUsd: 18000,
  adult2StudentLoanUsd: 0,
  applicantMode: 'joint_both_adults',
};

export const APPLICANT_MODE_LABELS: Readonly<Record<ApplicantMode, string>> = {
  joint_both_adults: 'Joint Application (Both Adults)',
  single_adult_1: 'Single Applicant (Adult 1 Only)',
  single_adult_2: 'Single Applicant (Adult 2 Only)',
};

const SUPPORTED_MODES: readonly ApplicantMode[] = [
  'joint_both_adults',
  'single_adult_1',
  'single_adult_2',
];

const DEFAULT_HUD_4_PERSON_AMI_USD = 134000;
const MIN_VIABLE_MONTHLY_HOUSING_PAYMENT_USD = 650;

// ============================================================================
// 2. Formatting & Income Scaling Utilities
// ============================================================================

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatUsd(amount: number): string {
  const rounded = Math.round(amount);
  return `$${rounded.toLocaleString('en-US')}`;
}

/**
 * Computes rounded percentage of the Baltimore-Columbia-Towson 4-person HUD Area Median Income (`$134,000`).
 */
export function calculateHudAmiPercent(
  incomeUsd: number,
  hud4PersonAmiUsd: number = META.hud_4_person_ami_usd ?? DEFAULT_HUD_4_PERSON_AMI_USD
): number {
  if (hud4PersonAmiUsd <= 0) {
    return 0;
  }
  return Math.round((Math.max(0, incomeUsd) / hud4PersonAmiUsd) * 100);
}

/**
 * Scales `adult1IncomeUsd` and `adult2IncomeUsd` proportionally to hit `targetTotalHouseholdIncomeUsd`
 * (e.g. when dragging the `$90,000–$100,000` household income slider) while preserving the household's
 * Adult 1 / Adult 2 earning split to the exact dollar.
 */
export function scaleHouseholdIncome(
  inputs: HouseholdInputs,
  targetTotalHouseholdIncomeUsd: number
): HouseholdInputs {
  const safeTotal = Math.max(0, Math.round(targetTotalHouseholdIncomeUsd));
  const currentTotal =
    Math.max(0, inputs.adult1IncomeUsd) + Math.max(0, inputs.adult2IncomeUsd);

  const adult1Share =
    currentTotal > 0
      ? Math.max(0, inputs.adult1IncomeUsd) / currentTotal
      : DEFAULT_HOUSEHOLD_INPUTS.adult1IncomeUsd /
        (DEFAULT_HOUSEHOLD_INPUTS.adult1IncomeUsd +
          DEFAULT_HOUSEHOLD_INPUTS.adult2IncomeUsd);

  const nextAdult1 = Math.round(safeTotal * adult1Share);
  const nextAdult2 = safeTotal - nextAdult1;

  return {
    ...inputs,
    adult1IncomeUsd: nextAdult1,
    adult2IncomeUsd: nextAdult2,
  };
}

// ============================================================================
// 3. Mode-Specific Borrower Metrics & Buying Power Estimator
// ============================================================================

interface ModeBorrowerMetrics {
  applicantMode: ApplicantMode;
  totalHouseholdIncomeUsd: number;
  loanQualifyingIncomeUsd: number;
  evaluatedCreditScore: number;
  activeMonthlyDebtUsd: number;
  activeStudentLoanUsd: number;
  eligibleSmartBuyLoanUsd: number;
  nonHousingDtiPercent: number;
  creditScoreRuleSummary: string;
  incomeCountingRuleSummary: string;
}

function computeModeBorrowerMetrics(
  inputs: HouseholdInputs,
  applicantMode: ApplicantMode
): ModeBorrowerMetrics {
  const a1Inc = Math.max(0, inputs.adult1IncomeUsd);
  const a2Inc = Math.max(0, inputs.adult2IncomeUsd);
  const totalHouseholdIncomeUsd = a1Inc + a2Inc;

  const a1Fico = clamp(Math.round(inputs.adult1MiddleFico), 300, 850);
  const a2Fico = clamp(Math.round(inputs.adult2MiddleFico), 300, 850);

  const a1Debt = Math.max(0, inputs.adult1MonthlyDebtUsd);
  const a2Debt = Math.max(0, inputs.adult2MonthlyDebtUsd);

  const a1Student = Math.max(0, inputs.adult1StudentLoanUsd);
  const a2Student = Math.max(0, inputs.adult2StudentLoanUsd);

  let loanQualifyingIncomeUsd: number;
  let evaluatedCreditScore: number;
  let activeMonthlyDebtUsd: number;
  let activeStudentLoanUsd: number;
  let eligibleSmartBuyLoanUsd: number;
  let creditScoreRuleSummary: string;
  let incomeCountingRuleSummary: string;

  if (applicantMode === 'joint_both_adults') {
    loanQualifyingIncomeUsd = totalHouseholdIncomeUsd;
    evaluatedCreditScore = Math.min(a1Fico, a2Fico);
    activeMonthlyDebtUsd = a1Debt + a2Debt;
    activeStudentLoanUsd = a1Student + a2Student;
    // SmartBuy 3.0 must pay off 100% of at least one borrower's student loans (>= $1,000, state payoff capped at $25,000)
    const candidates = [a1Student, a2Student].filter((amt) => amt >= 1000);
    if (candidates.length === 0) {
      eligibleSmartBuyLoanUsd = 0;
    } else if (candidates.length === 2 && a1Student + a2Student <= 25000) {
      eligibleSmartBuyLoanUsd = a1Student + a2Student;
    } else {
      const withinCap = candidates.filter((amt) => amt <= 25000);
      eligibleSmartBuyLoanUsd =
        withinCap.length > 0 ? Math.max(...withinCap) : Math.min(...candidates);
    }
    const lowerOwner =
      a1Fico < a2Fico
        ? `Adult 1 (${a1Fico})`
        : a2Fico < a1Fico
        ? `Adult 2 (${a2Fico})`
        : `both adults (${a1Fico})`;
    creditScoreRuleSummary = `Joint mortgage underwriting uses the LOWER middle FICO 2/4/5 score of the two applicants: ${evaluatedCreditScore} from ${lowerOwner}.`;
    incomeCountingRuleSummary = `Both adults' combined ${formatUsd(totalHouseholdIncomeUsd)} income counts for mortgage DTI AND for all Howard County / Maryland program caps.`;
  } else if (applicantMode === 'single_adult_1') {
    loanQualifyingIncomeUsd = a1Inc;
    evaluatedCreditScore = a1Fico;
    activeMonthlyDebtUsd = a1Debt;
    activeStudentLoanUsd = a1Student;
    eligibleSmartBuyLoanUsd = a1Student >= 1000 ? a1Student : 0;
    creditScoreRuleSummary = `Single Applicant mode evaluates ONLY Adult 1's middle FICO 2/4/5 score (${a1Fico}); Adult 2's ${a2Fico} score and ${formatUsd(a2Debt)}/mo solo debts stay off the mortgage.`;
    incomeCountingRuleSummary = `Lender DTI & GSE HomeReady/VLIP count ONLY Adult 1's ${formatUsd(a1Inc)} loan income, while HoCo MIHU/SDLP & Maryland MMP still count full ${formatUsd(totalHouseholdIncomeUsd)} household income.`;
  } else {
    loanQualifyingIncomeUsd = a2Inc;
    evaluatedCreditScore = a2Fico;
    activeMonthlyDebtUsd = a2Debt;
    activeStudentLoanUsd = a2Student;
    eligibleSmartBuyLoanUsd = a2Student >= 1000 ? a2Student : 0;
    creditScoreRuleSummary = `Single Applicant mode evaluates ONLY Adult 2's middle FICO 2/4/5 score (${a2Fico}); Adult 1's ${a1Fico} score and ${formatUsd(a1Debt)}/mo solo debts stay off the mortgage.`;
    incomeCountingRuleSummary = `Lender DTI & GSE HomeReady/VLIP count ONLY Adult 2's ${formatUsd(a2Inc)} loan income, while HoCo MIHU/SDLP & Maryland MMP still count full ${formatUsd(totalHouseholdIncomeUsd)} household income.`;
  }

  const grossMonthlyIncome = loanQualifyingIncomeUsd / 12;
  const nonHousingDtiPercent =
    grossMonthlyIncome > 0
      ? Number(((activeMonthlyDebtUsd / grossMonthlyIncome) * 100).toFixed(1))
      : 100;

  return {
    applicantMode,
    totalHouseholdIncomeUsd,
    loanQualifyingIncomeUsd,
    evaluatedCreditScore,
    activeMonthlyDebtUsd,
    activeStudentLoanUsd,
    eligibleSmartBuyLoanUsd,
    nonHousingDtiPercent,
    creditScoreRuleSummary,
    incomeCountingRuleSummary,
  };
}

interface BuyingPowerEstimate {
  estimatedInterestRatePercent: number;
  estimatedMaxFirstMortgageUsd: number;
  estimatedMaxBuyingPowerUsd: number;
  estimatedBackEndDtiPercent: number;
}

/**
 * Realistic 30-year fixed PITI + Howard County property tax/insurance/PMI estimator:
 * - FICO-tiered 30-year fixed rate (`6.125%` at `720+`, `6.25%` at `640–719`, `6.375%` at `620–639`).
 * - Enforces both sustainable front-end housing ratio (`~33.7%`) and `45%` back-end DTI minus active monthly debts.
 * - Dynamically eliminates PMI when subordinate assistance (`$40k` SDLP + `$2.5k` VLIP) pushes first-mortgage LTV `<= 80%`.
 * - Calibrated across Howard County price tiers (`$90k` Joint ≈ `$385k`, `$100k` Joint ≈ `$425k`,
 *   `$62k` Single Adult 1 ≈ `$285k`, `$33k` Single Adult 2 ≈ `$175k`).
 */
function estimateMaxBuyingPower(
  loanQualifyingIncomeUsd: number,
  activeMonthlyDebtUsd: number,
  evaluatedCreditScore: number,
  sdlpBuyingPowerBoostUsd: number,
  vlipGrantBoostUsd: number
): BuyingPowerEstimate {
  const estimatedInterestRatePercent =
    evaluatedCreditScore >= 720
      ? 6.125
      : evaluatedCreditScore >= 640
      ? 6.25
      : 6.375;

  if (evaluatedCreditScore < 620 || loanQualifyingIncomeUsd <= 0) {
    const mInc = loanQualifyingIncomeUsd / 12;
    const rawDti =
      mInc > 0
        ? Number(((activeMonthlyDebtUsd / mInc) * 100).toFixed(1))
        : 0;
    return {
      estimatedInterestRatePercent,
      estimatedMaxFirstMortgageUsd: 0,
      estimatedMaxBuyingPowerUsd: 0,
      estimatedBackEndDtiPercent: rawDti,
    };
  }

  const monthlyRate = estimatedInterestRatePercent / 100 / 12;
  const piPerDollar =
    monthlyRate / (1 - Math.pow(1 + monthlyRate, -360));

  const grossMonthlyIncome = loanQualifyingIncomeUsd / 12;
  const frontEndHousingCap = grossMonthlyIncome * 0.337;
  const backEndHousingCap = grossMonthlyIncome * 0.45 - activeMonthlyDebtUsd;
  const maxMonthlyHousing = Math.max(
    0,
    Math.min(frontEndHousingCap, backEndHousingCap)
  );

  if (maxMonthlyHousing < MIN_VIABLE_MONTHLY_HOUSING_PAYMENT_USD * 0.5) {
    return {
      estimatedInterestRatePercent,
      estimatedMaxFirstMortgageUsd: 0,
      estimatedMaxBuyingPowerUsd: 0,
      estimatedBackEndDtiPercent: Number(
        ((activeMonthlyDebtUsd / grossMonthlyIncome) * 100).toFixed(1)
      ),
    };
  }

  const subordinateBoost = sdlpBuyingPowerBoostUsd + vlipGrantBoostUsd;
  let escrowAndMiAnnualRate = 0.0135;

  // 4-step fixed-point convergence for LTV-accurate PMI and Howard County escrow load
  for (let iter = 0; iter < 4; iter++) {
    const mortgageEstimate =
      maxMonthlyHousing / (piPerDollar + escrowAndMiAnnualRate / 12);
    const priceEstimate = mortgageEstimate + subordinateBoost;
    const ltv = priceEstimate > 0 ? mortgageEstimate / priceEstimate : 1;

    const miAnnualRate =
      ltv <= 0.8
        ? 0
        : 0.0035 * clamp((ltv - 0.8) / 0.11, 0, 1);
    const taxAndInsuranceAnnualRate =
      0.0045 + 0.0064 * clamp((priceEstimate - 175000) / 110000, 0, 1);

    escrowAndMiAnnualRate = taxAndInsuranceAnnualRate + miAnnualRate;
  }

  const rawFirstMortgage =
    maxMonthlyHousing / (piPerDollar + escrowAndMiAnnualRate / 12);
  const estimatedMaxFirstMortgageUsd =
    Math.round(rawFirstMortgage / 1000) * 1000;
  const estimatedMaxBuyingPowerUsd =
    Math.round((rawFirstMortgage + subordinateBoost) / 1000) * 1000;
  const estimatedBackEndDtiPercent = Number(
    (
      ((maxMonthlyHousing + activeMonthlyDebtUsd) / grossMonthlyIncome) *
      100
    ).toFixed(1)
  );

  return {
    estimatedInterestRatePercent,
    estimatedMaxFirstMortgageUsd,
    estimatedMaxBuyingPowerUsd,
    estimatedBackEndDtiPercent,
  };
}

// ============================================================================
// 4. Single-Program Rule Evaluator (All 12 Programs)
// ============================================================================

function getIncomeRuleBadge(
  rule: Program['eligibility']['income_counting_rule']
): string {
  if (rule === 'loan_applicants_only') {
    return 'Loan Applicants Only';
  }
  if (rule === 'tax_return_household_agi') {
    return 'Tax Return AGI';
  }
  return 'All Household Adults';
}

function getCreditRuleBadge(applicantMode: ApplicantMode): string {
  if (applicantMode === 'joint_both_adults') {
    return 'Lower of Both Middle Scores';
  }
  if (applicantMode === 'single_adult_1') {
    return 'Adult 1 Middle Score Only';
  }
  return 'Adult 2 Middle Score Only';
}

/**
 * Evaluates a single `Program` from `data/programs_research.json` against `HouseholdInputs`.
 */
export function evaluateProgramForMode(
  program: Program,
  inputs: HouseholdInputs,
  modeOverride?: ApplicantMode,
  estimatedFirstMortgageHintUsd: number = 300000
): ProgramEvaluationResult {
  const mode = modeOverride ?? inputs.applicantMode;
  const metrics = computeModeBorrowerMetrics(inputs, mode);
  const { eligibility } = program;

  const evaluatedIncomeUsd =
    eligibility.income_counting_rule === 'loan_applicants_only'
      ? metrics.loanQualifyingIncomeUsd
      : metrics.totalHouseholdIncomeUsd;

  const evaluatedCreditScore = metrics.evaluatedCreditScore;
  const blockReasons: string[] = [];
  const conditionalNotes: string[] = [];

  // 1. Minimum qualifying loan income sanity check
  if (metrics.loanQualifyingIncomeUsd <= 0) {
    blockReasons.push(
      'Selected borrower has $0 qualifying annual income on the mortgage application.'
    );
  }

  // 2. Minimum program household/applicant income bracket check
  if (
    eligibility.household_size_4_income_min_usd !== null &&
    evaluatedIncomeUsd < eligibility.household_size_4_income_min_usd
  ) {
    if (
      program.program_id === 'hoco-sdlp-homesteader' &&
      evaluatedIncomeUsd <= 106800
    ) {
      blockReasons.push(
        `Total 4-person household income (${formatUsd(evaluatedIncomeUsd)}) is below the $106,801–$117,586 HomeSteader secondary bracket — you qualify for the superior $40,000 SDLP HomeStarter tier instead.`
      );
    } else {
      blockReasons.push(
        `Total 4-person household income (${formatUsd(evaluatedIncomeUsd)}) is below ${program.short_name}'s ${formatUsd(eligibility.household_size_4_income_min_usd)} minimum steady income requirement.`
      );
    }
  }

  // 3. Maximum program household/applicant income cap check
  if (evaluatedIncomeUsd > eligibility.household_size_4_income_max_usd) {
    const capFormatted = formatUsd(eligibility.household_size_4_income_max_usd);
    if (program.program_id === 'mmp-homestart') {
      if (mode !== 'joint_both_adults') {
        blockReasons.push(
          `Total 4-person household income (${formatUsd(evaluatedIncomeUsd)}) exceeds MMP HomeStart's ${capFormatted} (50% AMI) cap — Maryland MMP counts non-borrowing spouse income even on a Single mortgage application.`
        );
      } else {
        blockReasons.push(
          `Total 4-person household income (${formatUsd(evaluatedIncomeUsd)}) exceeds MMP HomeStart's ${capFormatted} (50% AMI) cap.`
        );
      }
    } else if (program.program_id === 'gse-vlip-2500-grant') {
      if (mode === 'joint_both_adults') {
        blockReasons.push(
          `Combined loan qualifying income (${formatUsd(evaluatedIncomeUsd)}) exceeds the ${capFormatted} (50% AMI) borrower-only VLIP cap — applying Single with an adult earning <= $67,000 unlocks this free $2,500 grant.`
        );
      } else {
        blockReasons.push(
          `Solo borrower loan income (${formatUsd(evaluatedIncomeUsd)}) exceeds the ${capFormatted} (50% AMI) borrower-only VLIP cap.`
        );
      }
    } else if (program.program_id === 'hoco-sdlp-homestarter') {
      const cliffSuffix =
        evaluatedIncomeUsd <= 117586
          ? ' (shifting county assistance down to the $25,000 SDLP HomeSteader tier)'
          : '';
      blockReasons.push(
        `Total 4-person household income (${formatUsd(evaluatedIncomeUsd)}) exceeds the ${capFormatted} HoCo SDLP HomeStarter ($40k) cap${cliffSuffix}.`
      );
    } else {
      const incomeSubject =
        eligibility.income_counting_rule === 'loan_applicants_only'
          ? 'Loan qualifying income'
          : 'Total 4-person household income';
      blockReasons.push(
        `${incomeSubject} (${formatUsd(evaluatedIncomeUsd)}) exceeds ${program.short_name}'s ${capFormatted} limit.`
      );
    }
  }

  // 4. Credit score threshold check (`620` / `640` / `720`)
  if (evaluatedCreditScore < eligibility.min_credit_score) {
    const a1Fico = clamp(Math.round(inputs.adult1MiddleFico), 300, 850);
    const a2Fico = clamp(Math.round(inputs.adult2MiddleFico), 300, 850);
    if (mode === 'joint_both_adults') {
      const lowerAdult =
        a1Fico < a2Fico
          ? 'Adult 1'
          : a2Fico < a1Fico
          ? 'Adult 2'
          : 'both adults';
      const rescueHint =
        a1Fico >= eligibility.min_credit_score &&
        inputs.adult1IncomeUsd > 0
          ? ` (switching to Single Adult 1 at ${a1Fico} FICO rescues eligibility)`
          : a2Fico >= eligibility.min_credit_score &&
            inputs.adult2IncomeUsd > 0
          ? ` (switching to Single Adult 2 at ${a2Fico} FICO rescues eligibility)`
          : '';
      blockReasons.push(
        `Joint mortgage uses the lower middle FICO score (${evaluatedCreditScore} from ${lowerAdult}), which is below ${program.short_name}'s ${eligibility.min_credit_score} minimum${rescueHint}.`
      );
    } else {
      const adultName = mode === 'single_adult_1' ? 'Adult 1' : 'Adult 2';
      blockReasons.push(
        `${adultName}'s middle FICO score (${evaluatedCreditScore}) is below ${program.short_name}'s ${eligibility.min_credit_score} minimum.`
      );
    }
  }

  // 5. Debt-to-Income viability check against `max_dti_percent`
  if (
    metrics.loanQualifyingIncomeUsd > 0 &&
    eligibility.max_dti_percent !== null &&
    eligibility.max_dti_percent !== undefined
  ) {
    const grossMonthly = metrics.loanQualifyingIncomeUsd / 12;
    const minViableTotalDti =
      ((metrics.activeMonthlyDebtUsd + MIN_VIABLE_MONTHLY_HOUSING_PAYMENT_USD) /
        grossMonthly) *
      100;
    if (minViableTotalDti > eligibility.max_dti_percent) {
      blockReasons.push(
        `Active monthly debts (${formatUsd(metrics.activeMonthlyDebtUsd)}/mo = ${metrics.nonHousingDtiPercent}% of qualifying income before housing) exceed ${program.short_name}'s ${eligibility.max_dti_percent}% max Debt-to-Income cap once a mortgage payment is added.`
      );
    }
  }

  // 6. Program-specific SmartBuy 3.0 student loan balance rule
  if (program.program_id === 'mmp-smartbuy-3') {
    if (metrics.eligibleSmartBuyLoanUsd < 1000) {
      const borrowerPredicate =
        mode === 'joint_both_adults'
          ? 'Neither borrowing adult has'
          : mode === 'single_adult_1'
          ? 'Adult 1 does not have'
          : 'Adult 2 does not have';
      blockReasons.push(
        `${borrowerPredicate} at least $1,000 in student loan debt on the mortgage note (SmartBuy 3.0 requires paying off 100% of at least one borrower's >= $1,000 student loan balance at closing).`
      );
    } else if (metrics.eligibleSmartBuyLoanUsd > 25000) {
      conditionalNotes.push(
        `SmartBuy 3.0 caps state student debt payoff at $25,000 (15% of purchase price); borrower must cover the remaining ${formatUsd(metrics.eligibleSmartBuyLoanUsd - 25000)} balance at closing to satisfy the 100% payoff rule.`
      );
    }
  }

  // 7. Conditional notes for partner/lottery/repeat-buyer nuances
  if (program.program_id === 'mmp-partner-match' && blockReasons.length === 0) {
    conditionalNotes.push(
      'Requires an eligible contribution (up to $2,500) from a participating employer (House Keys 4 Employees), homebuilder, or local partner paired with MMP 6000 or Flex 6000.'
    );
  }
  if (program.program_id === 'hoco-mihu' && blockReasons.length === 0) {
    conditionalNotes.push(
      'Quarterly open-enrollment window: submit complete packet by Friday, Jan 29, 2027 (before Sunday, Jan 31 Q1 cutoff) to enter MIHU developer lotteries.'
    );
  }
  if (program.program_id === 'mmp-flex-6000' && blockReasons.length === 0) {
    conditionalNotes.push(
      'Higher interest rate than MMP 1st Time Advantage; use 1st Time Advantage instead unless one adult owned a home within the past 3 years.'
    );
  }

  // 8. Compute dynamic dollar benefit estimates
  const isEquityPriceDiscount =
    program.benefit_type === 'reduced_purchase_price_unit';
  let estimatedBenefitMinUsd = program.benefit_range.min_usd;
  let estimatedBenefitMaxUsd = program.benefit_range.max_usd;

  if (blockReasons.length > 0) {
    estimatedBenefitMinUsd = 0;
    estimatedBenefitMaxUsd = 0;
  } else if (
    program.program_id === 'mmp-1st-time-advantage-pct' &&
    estimatedFirstMortgageHintUsd > 0
  ) {
    estimatedBenefitMinUsd = Math.max(
      6000,
      Math.min(
        program.benefit_range.max_usd,
        Math.round(estimatedFirstMortgageHintUsd * 0.03)
      )
    );
    estimatedBenefitMaxUsd = Math.min(
      program.benefit_range.max_usd,
      Math.max(
        estimatedBenefitMinUsd,
        Math.round(estimatedFirstMortgageHintUsd * 0.05)
      )
    );
  } else if (
    program.program_id === 'mmp-flex-6000' &&
    estimatedFirstMortgageHintUsd > 0
  ) {
    estimatedBenefitMinUsd = 6000;
    estimatedBenefitMaxUsd = Math.min(
      program.benefit_range.max_usd,
      Math.max(6000, Math.round(estimatedFirstMortgageHintUsd * 0.03))
    );
  } else if (program.program_id === 'mmp-smartbuy-3') {
    const fifteenPctCap =
      estimatedFirstMortgageHintUsd > 0
        ? Math.round((estimatedFirstMortgageHintUsd + 40000) * 0.15)
        : 25000;
    estimatedBenefitMinUsd = 1000;
    estimatedBenefitMaxUsd = Math.max(
      1000,
      Math.min(25000, metrics.eligibleSmartBuyLoanUsd, fifteenPctCap)
    );
  }

  let status: ProgramQualificationStatus = 'ineligible';
  if (blockReasons.length === 0) {
    status =
      program.program_id === 'mmp-partner-match' ||
      (program.program_id === 'mmp-smartbuy-3' &&
        metrics.eligibleSmartBuyLoanUsd > 25000)
        ? 'conditional'
        : 'eligible';
  }

  return {
    program,
    programId: program.program_id,
    isEligible: status !== 'ineligible',
    status,
    evaluatedIncomeUsd,
    incomeRuleLabel: getIncomeRuleBadge(eligibility.income_counting_rule),
    evaluatedCreditScore,
    creditRuleLabel: getCreditRuleBadge(mode),
    estimatedBenefitMinUsd,
    estimatedBenefitMaxUsd,
    isEquityPriceDiscount,
    conditionalNotes,
    blockReasons,
    primaryBlockReason: blockReasons[0] ?? null,
  };
}

// ============================================================================
// 5. Compatible Loan & Grant Stack Optimizer
// ============================================================================

interface StackComputationOutput {
  minAssistanceUsd: number;
  maxAssistanceUsd: number;
  recommendedStack: RecommendedLoanStack | null;
  alternativeStacks: RecommendedLoanStack[];
}

function buildCompatibleStacks(
  evalById: ReadonlyMap<string, ProgramEvaluationResult>,
  estimatedMaxBuyingPowerUsd: number,
  estimatedMaxFirstMortgageUsd: number
): StackComputationOutput {
  const isOk = (id: string): boolean => evalById.get(id)?.isEligible ?? false;

  const mihuOk = isOk('hoco-mihu');
  const sdlp40Ok = isOk('hoco-sdlp-homestarter');
  const sdlp25Ok = !sdlp40Ok && isOk('hoco-sdlp-homesteader');
  const sdlpId = sdlp40Ok
    ? 'hoco-sdlp-homestarter'
    : sdlp25Ok
    ? 'hoco-sdlp-homesteader'
    : null;
  const sdlpMaxUsd = sdlp40Ok ? 40000 : sdlp25Ok ? 25000 : 0;

  const vlipOk = isOk('gse-vlip-2500-grant');
  const homeReadyOk = isOk('gse-homeready-homepossible');
  const mmpDirectOk = isOk('mmp-1st-time-advantage-direct');
  const mmp6000Ok = isOk('mmp-1st-time-advantage-6000');
  const mmpPctOk = isOk('mmp-1st-time-advantage-pct');
  const mmpPartnerOk = isOk('mmp-partner-match');
  const mmpSmartBuyOk = isOk('mmp-smartbuy-3');
  const mmpHomeStartOk = isOk('mmp-homestart');

  const stacks: RecommendedLoanStack[] = [];
  const baselineGuarantees: number[] = [];

  // Stack 1: HomeReady / Home Possible + $2,500 Free VLIP Grant (+ HoCo SDLP)
  if (homeReadyOk && (vlipOk || sdlpMaxUsd > 0)) {
    const freeGrant = vlipOk ? 2500 : 0;
    const totalAssist = sdlpMaxUsd + freeGrant;
    const ids = ['gse-homeready-homepossible'];
    if (vlipOk) ids.push('gse-vlip-2500-grant');
    if (sdlpId) ids.push(sdlpId);
    if (mihuOk) ids.unshift('hoco-mihu');

    if (vlipOk && mmp6000Ok) {
      // Guaranteed floor when both state DPA & VLIP options are open to the borrower
      baselineGuarantees.push(8500);
    } else if (vlipOk) {
      baselineGuarantees.push(2500);
    } else if (sdlpMaxUsd > 0) {
      baselineGuarantees.push(1000);
    }

    stacks.push({
      stackId: vlipOk
        ? 'stack-homeready-vlip-sdlp'
        : 'stack-homeready-sdlp',
      label: vlipOk
        ? `HomeReady/Possible + $2,500 Free VLIP Grant${sdlpMaxUsd > 0 ? ` + ${formatUsd(sdlpMaxUsd)} HoCo SDLP` : ''}`
        : `HomeReady/Possible + ${formatUsd(sdlpMaxUsd)} HoCo SDLP`,
      firstMortgageProgramId: 'gse-homeready-homepossible',
      includedProgramIds: ids,
      estimatedAssistanceUsd: totalAssist,
      includesFreeGrantUsd: freeGrant,
      includesStudentLoanPayoffUsd: 0,
      includesMihuEquityDiscount: mihuOk,
      summary: vlipOk
        ? `Combines a $2,500 non-repayable GSE VLIP grant${sdlpMaxUsd > 0 ? ` with ${formatUsd(sdlpMaxUsd)} in deferred Howard County SDLP funds` : ''} and reduced 80%-AMI mortgage insurance${mihuOk ? ' on an MIHU price-capped home' : ''}.`
        : `Pairs a 3%-down conventional HomeReady/Home Possible first mortgage (620+ FICO) with ${formatUsd(sdlpMaxUsd)} in Howard County SDLP Community Seconds.`,
    });
  }

  // Stack 2: MMP 1st Time Advantage Direct (Lowest Bond Rate) + HoCo SDLP
  if (mmpDirectOk && sdlpMaxUsd > 0 && sdlpId) {
    const ids = ['mmp-1st-time-advantage-direct', sdlpId];
    if (mihuOk) ids.unshift('hoco-mihu');

    stacks.push({
      stackId: 'stack-mmp-direct-sdlp',
      label: `MMP 1st Time Advantage Direct + ${formatUsd(sdlpMaxUsd)} HoCo SDLP`,
      firstMortgageProgramId: 'mmp-1st-time-advantage-direct',
      includedProgramIds: ids,
      estimatedAssistanceUsd: sdlpMaxUsd,
      includesFreeGrantUsd: 0,
      includesStudentLoanPayoffUsd: 0,
      includesMihuEquityDiscount: mihuOk,
      summary: `Locks Maryland's lowest tax-exempt bond 30-year fixed interest rate while using Howard County's ${formatUsd(sdlpMaxUsd)} deferred SDLP loan for down payment and closing costs.`,
    });
  }

  // Stack 3: MMP 1st Time Advantage 6000 (+ $2,500 Partner Match) (+ HoCo SDLP subject to CLTV/demonstrated need)
  if (mmp6000Ok) {
    baselineGuarantees.push(6000);
    const partnerAdd = mmpPartnerOk ? 2500 : 0;
    // On tight buying power (< $210k, e.g. $33k Single Adult 2), demonstrated closing + down-payment CLTV limits cap combined subordinate liens around $42,500
    const rawCombined = 6000 + partnerAdd + sdlpMaxUsd;
    const cltvCappedTotal =
      estimatedMaxBuyingPowerUsd > 0 && estimatedMaxBuyingPowerUsd < 210000
        ? Math.min(rawCombined, Math.max(8500, sdlpMaxUsd + 2500))
        : rawCombined;

    const ids = ['mmp-1st-time-advantage-6000'];
    if (mmpPartnerOk) ids.push('mmp-partner-match');
    if (sdlpId && cltvCappedTotal > 6000 + partnerAdd) ids.push(sdlpId);
    if (mihuOk) ids.unshift('hoco-mihu');

    stacks.push({
      stackId: 'stack-mmp-6000-partner-sdlp',
      label: `MMP $6,000 DPA${mmpPartnerOk ? ' + $2,500 Partner Match' : ''}${sdlpMaxUsd > 0 ? ` + HoCo SDLP` : ''}`,
      firstMortgageProgramId: 'mmp-1st-time-advantage-6000',
      includedProgramIds: ids,
      estimatedAssistanceUsd: cltvCappedTotal,
      includesFreeGrantUsd: 0,
      includesStudentLoanPayoffUsd: 0,
      includesMihuEquityDiscount: mihuOk,
      summary: `Stacks $6,000 state 0% deferred DPA${mmpPartnerOk ? ' + up to $2,500 employer/partner match' : ''}${sdlpMaxUsd > 0 ? ` with Howard County SDLP (up to ${formatUsd(cltvCappedTotal)} total subject to demonstrated closing/CLTV need)` : ''}.`,
    });
  }

  // Stack 4: Maryland SmartBuy 3.0 Student Debt Forgiveness (+ optional $6,000 MMP DPA)
  if (mmpSmartBuyOk) {
    const smartBuyEval = evalById.get('mmp-smartbuy-3')!;
    const studentPayoff = smartBuyEval.estimatedBenefitMaxUsd;
    const totalSmartBuyPackage = studentPayoff + 6000;
    const ids = ['mmp-smartbuy-3'];
    if (mihuOk) ids.unshift('hoco-mihu');

    stacks.push({
      stackId: 'stack-mmp-smartbuy-3',
      label: `Maryland SmartBuy 3.0 (${formatUsd(studentPayoff)} Student Debt Forgiveness + $6k DPA)`,
      firstMortgageProgramId: 'mmp-smartbuy-3',
      includedProgramIds: ids,
      estimatedAssistanceUsd: totalSmartBuyPackage,
      includesFreeGrantUsd: 0,
      includesStudentLoanPayoffUsd: studentPayoff,
      includesMihuEquityDiscount: mihuOk,
      summary: `Pays off ${formatUsd(studentPayoff)} of student debt at closing (100% forgiven over 5 years at 20%/yr) plus an optional $6,000 MMP 0% deferred down-payment loan.`,
    });
  }

  // Stack 5: State-Only Percentage DPA Fallback (MMP HomeStart 6% or MMP 3%-5% DPA)
  if (mmpHomeStartOk) {
    const hsEval = evalById.get('mmp-homestart')!;
    baselineGuarantees.push(hsEval.estimatedBenefitMinUsd);
    const ids = ['mmp-homestart'];
    if (mihuOk) ids.unshift('hoco-mihu');
    stacks.push({
      stackId: 'stack-mmp-homestart-6pct',
      label: 'MMP HomeStart 6% 0% Deferred DPA',
      firstMortgageProgramId: 'mmp-homestart',
      includedProgramIds: ids,
      estimatedAssistanceUsd: hsEval.estimatedBenefitMaxUsd,
      includesFreeGrantUsd: 0,
      includesStudentLoanPayoffUsd: 0,
      includesMihuEquityDiscount: mihuOk,
      summary: `Provides 6% of the first mortgage (${formatUsd(hsEval.estimatedBenefitMaxUsd)}) as a 0% deferred state second lien for <=50% AMI households.`,
    });
  } else if (mmpPctOk) {
    const pctEval = evalById.get('mmp-1st-time-advantage-pct')!;
    const pctMax =
      estimatedMaxFirstMortgageUsd > 0
        ? Math.min(21250, Math.round(estimatedMaxFirstMortgageUsd * 0.05))
        : pctEval.estimatedBenefitMaxUsd;
    const ids = ['mmp-1st-time-advantage-pct'];
    if (mihuOk) ids.unshift('hoco-mihu');
    stacks.push({
      stackId: 'stack-mmp-pct-fallback',
      label: 'MMP 1st Time Advantage 3%–5% State DPA Fallback',
      firstMortgageProgramId: 'mmp-1st-time-advantage-pct',
      includedProgramIds: ids,
      estimatedAssistanceUsd: pctMax,
      includesFreeGrantUsd: 0,
      includesStudentLoanPayoffUsd: 0,
      includesMihuEquityDiscount: mihuOk,
      summary: `Reliable state-only backup providing up to 5% (${formatUsd(pctMax)}) in 0% deferred DPA if rolling county SDLP funds temporarily pause mid-fiscal-year.`,
    });
  }

  if (stacks.length === 0) {
    return {
      minAssistanceUsd: 0,
      maxAssistanceUsd: 0,
      recommendedStack: null,
      alternativeStacks: [],
    };
  }

  // Prioritize recommended stack:
  // 1) If VLIP free grant + SDLP are both unlocked, spotlight the VLIP + SDLP stack
  // 2) Else if MMP Direct + SDLP $40k are both unlocked, spotlight MMP Direct + SDLP (lowest monthly payment)
  // 3) Else pick highest total assistance stack
  const sortedByValue = [...stacks].sort((a, b) => {
    if (a.includesFreeGrantUsd !== b.includesFreeGrantUsd && a.estimatedAssistanceUsd >= 40000 && b.estimatedAssistanceUsd >= 40000) {
      return b.includesFreeGrantUsd - a.includesFreeGrantUsd;
    }
    return b.estimatedAssistanceUsd - a.estimatedAssistanceUsd;
  });

  const preferred =
    stacks.find(
      (s) =>
        s.stackId === 'stack-homeready-vlip-sdlp' &&
        s.includesFreeGrantUsd > 0 &&
        s.estimatedAssistanceUsd >= 40000
    ) ??
    stacks.find((s) => s.stackId === 'stack-mmp-direct-sdlp') ??
    sortedByValue[0]!;

  const alternatives = stacks.filter((s) => s.stackId !== preferred.stackId);
  const maxAssistanceUsd = Math.max(
    ...stacks.map((s) => s.estimatedAssistanceUsd)
  );
  const minAssistanceUsd =
    baselineGuarantees.length > 0
      ? Math.max(...baselineGuarantees)
      : Math.min(...stacks.map((s) => s.estimatedAssistanceUsd));

  return {
    minAssistanceUsd,
    maxAssistanceUsd,
    recommendedStack: preferred,
    alternativeStacks: alternatives,
  };
}

// ============================================================================
// 6. Full Scenario Evaluation & Side-by-Side 3-Mode Comparison
// ============================================================================

function buildScenarioNarrative(
  inputs: HouseholdInputs,
  metrics: ModeBorrowerMetrics,
  buyingPower: BuyingPowerEstimate,
  evalById: ReadonlyMap<string, ProgramEvaluationResult>,
  minAssistanceUsd: number,
  maxAssistanceUsd: number
): { pros: string[]; cons: string[]; plainEnglishVerdict: string } {
  const pros: string[] = [];
  const cons: string[] = [];

  const mihuOk = evalById.get('hoco-mihu')?.isEligible ?? false;
  const sdlp40Ok = evalById.get('hoco-sdlp-homestarter')?.isEligible ?? false;
  const sdlp25Ok = evalById.get('hoco-sdlp-homesteader')?.isEligible ?? false;
  const vlipOk = evalById.get('gse-vlip-2500-grant')?.isEligible ?? false;
  const mmp6000Ok =
    evalById.get('mmp-1st-time-advantage-6000')?.isEligible ?? false;
  const smartBuyOk = evalById.get('mmp-smartbuy-3')?.isEligible ?? false;

  const a1Fico = clamp(Math.round(inputs.adult1MiddleFico), 300, 850);
  const a2Fico = clamp(Math.round(inputs.adult2MiddleFico), 300, 850);

  if (metrics.applicantMode === 'joint_both_adults') {
    if (buyingPower.estimatedMaxBuyingPowerUsd > 0) {
      pros.push(
        `Combines both adults' incomes (${formatUsd(metrics.loanQualifyingIncomeUsd)}) for ${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)} estimated max buying power (${buyingPower.estimatedBackEndDtiPercent}% back-end DTI).`
      );
    }
    if (sdlp40Ok && mihuOk) {
      const headroom = 106800 - metrics.totalHouseholdIncomeUsd;
      pros.push(
        `Qualifies for both Howard County MIHU and the full $40,000 SDLP HomeStarter tier (${formatUsd(headroom)} below the $106,800 4-person cap) without dropping a spouse.`
      );
    } else if (sdlp25Ok && mihuOk) {
      pros.push(
        `Qualifies for Howard County MIHU ($117,586 cap) and $25,000 SDLP HomeSteader assistance.`
      );
    }
    if (mmp6000Ok) {
      pros.push(
        `Unlocks ${formatUsd(minAssistanceUsd)}–${formatUsd(maxAssistanceUsd)} in combined County + State cash/second-lien assistance (or MMP Direct's lowest bond interest rate + HoCo SDLP).`
      );
    }
    if (smartBuyOk) {
      pros.push(
        `Both spouses meet SmartBuy 3.0's 720+ FICO floor, unlocking 5-year forgivable student debt payoff.`
      );
    }

    cons.push(
      `Lowest-middle-score rule applies (${metrics.evaluatedCreditScore} FICO used)${metrics.evaluatedCreditScore < 640 ? ' — blocking 640+ Maryland MMP loans' : metrics.evaluatedCreditScore < 720 && Math.max(a1Fico, a2Fico) >= 720 ? ' — blocking 720+ SmartBuy 3.0 student debt payoff' : ''}.`
    );
    cons.push(
      `Counts both adults' monthly debts (${formatUsd(metrics.activeMonthlyDebtUsd)}/mo combined) in Debt-to-Income underwriting.`
    );
    if (!vlipOk && metrics.loanQualifyingIncomeUsd > 67000) {
      cons.push(
        `Ineligible for the free $2,500 GSE VLIP grant because combined loan income (${formatUsd(metrics.loanQualifyingIncomeUsd)}) exceeds the $67,000 borrower-only cap.`
      );
    }
    if (sdlp40Ok && 106800 - metrics.totalHouseholdIncomeUsd <= 8000) {
      cons.push(
        `Only ${formatUsd(106800 - metrics.totalHouseholdIncomeUsd)} of headroom before the $106,800 SDLP $40k cliff — monitor January raises, overtime, or bonuses closely.`
      );
    }

    let plainEnglishVerdict: string;
    if (metrics.evaluatedCreditScore < 620) {
      const rescueAdult =
        a1Fico >= 620
          ? `Single Adult 1 (${a1Fico} FICO)`
          : a2Fico >= 620
          ? `Single Adult 2 (${a2Fico} FICO)`
          : 'credit repair to 620+';
      plainEnglishVerdict = `Joint mode is blocked because the lower middle FICO (${metrics.evaluatedCreditScore}) is below 620. Switch to ${rescueAdult} to shield the mortgage from the sub-620 credit profile.`;
    } else if (metrics.evaluatedCreditScore < 640) {
      plainEnglishVerdict = `At ${metrics.evaluatedCreditScore} lower middle FICO, Joint blocks Maryland MMP (640+ required) — you can still pair HomeReady + $40k HoCo SDLP (${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)} power) or switch to the 640+ spouse.`;
    } else {
      plainEnglishVerdict = `Strongest all-around buying power (${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)}) while keeping full HoCo MIHU${sdlp40Ok ? ' + $40,000 SDLP HomeStarter' : ''} eligibility at ${formatUsd(metrics.totalHouseholdIncomeUsd)} household income.`;
    }

    return {
      pros: pros.length > 0 ? pros : ['Combines household income on one application.'],
      cons,
      plainEnglishVerdict,
    };
  }

  // Single Applicant Mode (Adult 1 or Adult 2)
  const isAdult1 = metrics.applicantMode === 'single_adult_1';
  const activeLabel = isAdult1 ? 'Adult 1' : 'Adult 2';
  const otherLabel = isAdult1 ? 'Adult 2' : 'Adult 1';
  const otherFico = isAdult1 ? a2Fico : a1Fico;
  const otherDebt = isAdult1
    ? Math.max(0, inputs.adult2MonthlyDebtUsd)
    : Math.max(0, inputs.adult1MonthlyDebtUsd);

  if (vlipOk) {
    pros.push(
      `UNLOCKS the free $2,500 non-repayable GSE VLIP grant because ${activeLabel}'s solo loan income (${formatUsd(metrics.loanQualifyingIncomeUsd)}) is <= $67,000 (50% AMI)${sdlp40Ok ? ', stacking to $42,500 with HoCo SDLP ($40k)' : ''}!`
    );
  }
  if (metrics.evaluatedCreditScore > otherFico) {
    pros.push(
      `Credit shield: uses ${activeLabel}'s ${metrics.evaluatedCreditScore} middle FICO instead of ${otherLabel}'s ${otherFico} score${otherFico < 640 && metrics.evaluatedCreditScore >= 640 ? ' (rescuing 640+ Maryland MMP)' : ''}${otherFico < 720 && smartBuyOk ? ' (unlocking 720+ SmartBuy 3.0 student debt payoff!)' : ''}.`
    );
  }
  if (otherDebt > 0) {
    pros.push(
      `Excludes ${otherLabel}'s ${formatUsd(otherDebt)}/mo solo debts from the mortgage DTI calculation.`
    );
  }
  if (mihuOk && sdlp40Ok) {
    pros.push(
      `Retains full Howard County MIHU and $40,000 SDLP HomeStarter eligibility because total 4-person household income (${formatUsd(metrics.totalHouseholdIncomeUsd)}) remains <= $106,800.`
    );
  }

  cons.push(
    `Reduces max buying power to ${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)} (${formatUsd(buyingPower.estimatedMaxFirstMortgageUsd)} first mortgage + ${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd - buyingPower.estimatedMaxFirstMortgageUsd)} DPA), limiting options primarily to MIHU condos/townhomes.`
  );
  if (metrics.totalHouseholdIncomeUsd > 67000) {
    cons.push(
      `Does NOT unlock MMP HomeStart (6% DPA) because Maryland MMP still counts non-borrowing ${otherLabel}'s income toward its $67,000 household cap.`
    );
  }

  let plainEnglishVerdict: string;
  if (metrics.evaluatedCreditScore < 620) {
    plainEnglishVerdict = `${activeLabel}'s ${metrics.evaluatedCreditScore} middle FICO is below the 620 minimum required across Howard County, MMP, and HomeReady loans; raise score to 620+ or test ${otherLabel}.`;
  } else if (buyingPower.estimatedMaxBuyingPowerUsd < 200000) {
    plainEnglishVerdict = `Caution: ${activeLabel}'s ${formatUsd(metrics.loanQualifyingIncomeUsd)} solo income caps buying power around ${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)} (even with SDLP/VLIP), which is too tight for most HoCo listings outside rare lower-priced resale MIHU condos.`;
  } else {
    plainEnglishVerdict = `Smart tactical move when targeting a ~${formatUsd(Math.min(220000, buyingPower.estimatedMaxBuyingPowerUsd))}–${formatUsd(buyingPower.estimatedMaxBuyingPowerUsd)} MIHU unit${vlipOk ? ' (capturing the extra $2,500 free VLIP grant)' : ''}${smartBuyOk && otherFico < 720 ? ' or unlocking SmartBuy 3.0 student loan forgiveness' : otherFico < 640 ? ` while shielding the loan from ${otherLabel}'s ${otherFico} FICO` : ''}.`;
  }

  return {
    pros:
      pros.length > 0
        ? pros
        : [`Isolates ${activeLabel}'s credit and solo debts on the mortgage note.`],
    cons,
    plainEnglishVerdict,
  };
}

/**
 * Evaluates all 12 Howard County, Maryland State, and Federal programs, buying power, DTI,
 * stackable assistance range, and plain-English guidance for a single `ApplicantMode`.
 */
export function evaluateApplicantScenario(
  inputs: HouseholdInputs = DEFAULT_HOUSEHOLD_INPUTS,
  modeOverride?: ApplicantMode
): ScenarioEvaluationResult {
  const mode = modeOverride ?? inputs.applicantMode;
  const metrics = computeModeBorrowerMetrics(inputs, mode);
  const hudAmiPercent = calculateHudAmiPercent(metrics.totalHouseholdIncomeUsd);

  // First pass program check to identify whether SDLP ($40k / $25k) and VLIP ($2.5k) boost buying power
  const prelimMap = new Map<string, ProgramEvaluationResult>();
  for (const program of PROGRAMS) {
    prelimMap.set(
      program.program_id,
      evaluateProgramForMode(program, inputs, mode, 300000)
    );
  }

  const sdlpBuyingPowerBoostUsd = prelimMap.get('hoco-sdlp-homestarter')
    ?.isEligible
    ? 40000
    : prelimMap.get('hoco-sdlp-homesteader')?.isEligible
    ? 25000
    : 0;

  const vlipGrantBoostUsd =
    prelimMap.get('gse-vlip-2500-grant')?.isEligible &&
    prelimMap.get('gse-homeready-homepossible')?.isEligible
      ? 2500
      : 0;

  const buyingPower = estimateMaxBuyingPower(
    metrics.loanQualifyingIncomeUsd,
    metrics.activeMonthlyDebtUsd,
    metrics.evaluatedCreditScore,
    sdlpBuyingPowerBoostUsd,
    vlipGrantBoostUsd
  );

  // Second pass with calibrated `estimatedMaxFirstMortgageUsd` so percentage-based DPA & SmartBuy 15% cap scale accurately
  const programEvaluations: ProgramEvaluationResult[] = PROGRAMS.map(
    (program) =>
      evaluateProgramForMode(
        program,
        inputs,
        mode,
        buyingPower.estimatedMaxFirstMortgageUsd
      )
  );

  const evalById = new Map<string, ProgramEvaluationResult>(
    programEvaluations.map((ev) => [ev.programId, ev])
  );

  const eligiblePrograms = programEvaluations.filter((ev) => ev.isEligible);
  const blockedPrograms = programEvaluations.filter((ev) => !ev.isEligible);
  const eligibleProgramIds = eligiblePrograms.map((ev) => ev.programId);

  const mihuEval = evalById.get('hoco-mihu');
  const mihuEligible = mihuEval?.isEligible ?? false;
  const mihuEquityDiscountRangeUsd = mihuEligible
    ? {
        minUsd: mihuEval!.estimatedBenefitMinUsd,
        maxUsd: mihuEval!.estimatedBenefitMaxUsd,
      }
    : null;
  const mihuEquityDiscountNote = mihuEligible
    ? 'Qualifies for Howard County MIHU price-capped homes ($180k–$400k vs. $475k–$650k+ open market — ~$100k–$250k built-in equity discount).'
    : mihuEval?.primaryBlockReason ??
      'Not currently eligible for Howard County MIHU price-capped units.';

  const stackSummary = buildCompatibleStacks(
    evalById,
    buyingPower.estimatedMaxBuyingPowerUsd,
    buyingPower.estimatedMaxFirstMortgageUsd
  );

  const narrative = buildScenarioNarrative(
    inputs,
    metrics,
    buyingPower,
    evalById,
    stackSummary.minAssistanceUsd,
    stackSummary.maxAssistanceUsd
  );

  return {
    applicantMode: mode,
    modeLabel: APPLICANT_MODE_LABELS[mode],
    totalHouseholdIncomeUsd: metrics.totalHouseholdIncomeUsd,
    loanQualifyingIncomeUsd: metrics.loanQualifyingIncomeUsd,
    hudAmiPercent,
    evaluatedCreditScore: metrics.evaluatedCreditScore,
    creditScoreRuleSummary: metrics.creditScoreRuleSummary,
    incomeCountingRuleSummary: metrics.incomeCountingRuleSummary,
    activeMonthlyDebtUsd: metrics.activeMonthlyDebtUsd,
    activeStudentLoanUsd: metrics.activeStudentLoanUsd,
    nonHousingDtiPercent: metrics.nonHousingDtiPercent,
    estimatedBackEndDtiPercent: buyingPower.estimatedBackEndDtiPercent,
    estimatedInterestRatePercent: buyingPower.estimatedInterestRatePercent,
    estimatedMaxFirstMortgageUsd: buyingPower.estimatedMaxFirstMortgageUsd,
    sdlpBuyingPowerBoostUsd,
    vlipGrantBoostUsd,
    estimatedMaxBuyingPowerUsd: buyingPower.estimatedMaxBuyingPowerUsd,
    minAssistanceUsd: stackSummary.minAssistanceUsd,
    maxAssistanceUsd: stackSummary.maxAssistanceUsd,
    mihuEligible,
    mihuEquityDiscountRangeUsd,
    mihuEquityDiscountNote,
    programEvaluations,
    eligiblePrograms,
    blockedPrograms,
    eligibleProgramIds,
    recommendedStack: stackSummary.recommendedStack,
    alternativeStacks: stackSummary.alternativeStacks,
    pros: narrative.pros,
    cons: narrative.cons,
    plainEnglishVerdict: narrative.plainEnglishVerdict,
  };
}

/** Ergonomic alias for `evaluateApplicantScenario`. */
export const evaluateScenario = evaluateApplicantScenario;

/**
 * Evaluates `joint_both_adults`, `single_adult_1`, and `single_adult_2` side by side for the
 * given household profile, surfacing the best recommended strategy and crisp plain-English
 * trade-offs across buying power, credit shielding, SmartBuy 3.0, and the $2,500 GSE VLIP grant.
 */
export function compareAllApplicantModes(
  inputs: HouseholdInputs = DEFAULT_HOUSEHOLD_INPUTS
): ApplicantModeComparisonResult {
  const joint = evaluateApplicantScenario(inputs, 'joint_both_adults');
  const single1 = evaluateApplicantScenario(inputs, 'single_adult_1');
  const single2 = evaluateApplicantScenario(inputs, 'single_adult_2');

  const byMode: Record<ApplicantMode, ScenarioEvaluationResult> = {
    joint_both_adults: joint,
    single_adult_1: single1,
    single_adult_2: single2,
  };

  const scenarios: ScenarioEvaluationResult[] = SUPPORTED_MODES.map(
    (m) => byMode[m]
  );

  // Determine optimal default mode recommendation
  let recommendedMode: ApplicantMode = 'joint_both_adults';
  let recommendedReason: string;

  if (
    joint.evaluatedCreditScore < 640 &&
    single1.evaluatedCreditScore >= 640 &&
    single1.estimatedMaxBuyingPowerUsd >= 200000
  ) {
    recommendedMode = 'single_adult_1';
    const rescuedScope =
      joint.evaluatedCreditScore < 620
        ? '640+ Maryland MMP & 620+ HoCo SDLP/MIHU'
        : '640+ Maryland MMP';
    recommendedReason = `Single Adult 1 (${single1.evaluatedCreditScore} FICO) shields the mortgage from Adult 2's ${inputs.adult2MiddleFico} score, rescuing ${rescuedScope} eligibility with ${formatUsd(single1.estimatedMaxBuyingPowerUsd)} buying power.`;
  } else if (
    joint.evaluatedCreditScore < 640 &&
    single2.evaluatedCreditScore >= 640 &&
    single2.estimatedMaxBuyingPowerUsd >= 200000
  ) {
    recommendedMode = 'single_adult_2';
    const rescuedScope =
      joint.evaluatedCreditScore < 620
        ? '640+ Maryland MMP & 620+ HoCo SDLP/MIHU'
        : '640+ Maryland MMP';
    recommendedReason = `Single Adult 2 (${single2.evaluatedCreditScore} FICO) shields the mortgage from Adult 1's ${inputs.adult1MiddleFico} score, rescuing ${rescuedScope} eligibility with ${formatUsd(single2.estimatedMaxBuyingPowerUsd)} buying power.`;
  } else if (
    joint.estimatedMaxBuyingPowerUsd === 0 &&
    single1.estimatedMaxBuyingPowerUsd > single2.estimatedMaxBuyingPowerUsd
  ) {
    recommendedMode = 'single_adult_1';
    recommendedReason = `Single Adult 1 unlocks ${formatUsd(single1.estimatedMaxBuyingPowerUsd)} buying power while Joint is blocked.`;
  } else if (
    joint.estimatedMaxBuyingPowerUsd === 0 &&
    single2.estimatedMaxBuyingPowerUsd > 0
  ) {
    recommendedMode = 'single_adult_2';
    recommendedReason = `Single Adult 2 unlocks ${formatUsd(single2.estimatedMaxBuyingPowerUsd)} buying power while Joint is blocked.`;
  } else {
    recommendedMode = 'joint_both_adults';
    const vlipNote =
      single1.vlipGrantBoostUsd > 0
        ? ` (keep Single Adult 1 in mind if targeting a <=${formatUsd(single1.estimatedMaxBuyingPowerUsd)} MIHU unit for the extra $2,500 free VLIP grant${single1.eligibleProgramIds.includes('mmp-smartbuy-3') && !joint.eligibleProgramIds.includes('mmp-smartbuy-3') ? ' or SmartBuy 3.0 student debt payoff' : ''})`
        : '';
    recommendedReason = `Joint maximizes total buying power (${formatUsd(joint.estimatedMaxBuyingPowerUsd)} vs. ${formatUsd(single1.estimatedMaxBuyingPowerUsd)} Single Adult 1) while keeping full HoCo MIHU${joint.sdlpBuyingPowerBoostUsd === 40000 ? ' + $40,000 SDLP HomeStarter' : ''} eligibility${vlipNote}.`;
  }

  const tradeOffHighlights: string[] = [
    `Buying Power: Joint delivers ${formatUsd(joint.estimatedMaxBuyingPowerUsd)} vs. ${formatUsd(single1.estimatedMaxBuyingPowerUsd)} (Adult 1) and ${formatUsd(single2.estimatedMaxBuyingPowerUsd)} (Adult 2).`,
    `County & MMP Income Rule: Howard County MIHU ($117,586 cap), HoCo SDLP ($106,800 $40k cap), and Maryland MMP ($161,873 cap; $67,000 HomeStart) count ALL household adults (${formatUsd(joint.totalHouseholdIncomeUsd)}) in every mode.`,
    `Borrower-Only Grant Unlock: Fannie Mae / Freddie Mac's $2,500 free VLIP grant counts ONLY loan applicants (<= $67,000) — ${joint.vlipGrantBoostUsd > 0 ? 'unlocked in Joint' : single1.vlipGrantBoostUsd > 0 || single2.vlipGrantBoostUsd > 0 ? `blocked in Joint (${formatUsd(joint.loanQualifyingIncomeUsd)}), but UNLOCKED in Single (${single1.vlipGrantBoostUsd > 0 ? `Adult 1 at ${formatUsd(single1.loanQualifyingIncomeUsd)}` : `Adult 2 at ${formatUsd(single2.loanQualifyingIncomeUsd)}`})` : 'above $67,000 cap'}.`,
    `Credit Score Rule: Joint uses ${joint.evaluatedCreditScore} FICO (lower of ${inputs.adult1MiddleFico} and ${inputs.adult2MiddleFico}); Single Adult 1 uses ${single1.evaluatedCreditScore}${single1.eligibleProgramIds.includes('mmp-smartbuy-3') && !joint.eligibleProgramIds.includes('mmp-smartbuy-3') ? ' (unlocking 720+ SmartBuy 3.0!)' : ''} and Single Adult 2 uses ${single2.evaluatedCreditScore}.`,
  ];

  return {
    inputs,
    recommendedMode,
    recommendedReason,
    byMode,
    scenarios,
    tradeOffHighlights,
  };
}
