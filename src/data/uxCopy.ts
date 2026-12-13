import { calculateStepDates, STEPS } from './roadmapGraph';
import type { ComputedStepNode, Step } from '../types/dataContract';

export interface ParentStepCopy {
  phaseId: string;
  stepNumber: number;
  shortTitle: string;
  overviewHeadline: string;
  overviewBody: string;
}

export interface MiniStepCopy {
  stepId: string;
  stepNumber: number;
  code: string;
  shortTitle: string;
  beginnerExplanation: string;
}

export const PARENT_STEP_COPY_BY_PHASE_ID: Readonly<
  Record<string, ParentStepCopy>
> = {
  'phase-foundation': {
    phaseId: 'phase-foundation',
    stepNumber: 1,
    shortTitle: 'Credit & Paperwork',
    overviewHeadline: 'Build Your Credit & Paperwork Foundation',
    overviewBody:
      'Pull your free credit reports, verify your real mortgage scores, and organize your tax, pay, and savings records into one clean folder so lenders and Howard County can approve you fast.',
  },
  'phase-education': {
    phaseId: 'phase-education',
    stepNumber: 2,
    shortTitle: 'Counseling & Workshop',
    overviewHeadline: 'Complete Education & MIHU Orientation',
    overviewBody:
      'Finish your required HUD homebuyer education and attend Howard County’s free MIHU orientation workshop so your household qualifies for both county and state assistance.',
  },
  'phase-preapproval': {
    phaseId: 'phase-preapproval',
    stepNumber: 3,
    shortTitle: 'Pre-Approval & Scenario',
    overviewHeadline: 'Choose Your Loan Structure & Get Pre-Approved',
    overviewBody:
      'Decide whether one or both adults apply on the mortgage, add your January pay stubs, and secure a written pre-approval from a dual-certified Maryland and Howard County lender.',
  },
  'phase-enrollment': {
    phaseId: 'phase-enrollment',
    stepNumber: 4,
    shortTitle: 'MIHU & Grant Enrollment',
    overviewHeadline: 'Lock Your Grants & Submit Q1 Enrollment',
    overviewBody:
      'Confirm your county and state assistance stack, submit your complete Q1 MIHU packet before the end-of-January deadline, and activate unit alerts for closing.',
  },
};

export const MINI_STEP_COPY_BY_ID: Readonly<Record<string, MiniStepCopy>> = {
  'step-pull-credit-reports': {
    stepId: 'step-pull-credit-reports',
    stepNumber: 1,
    code: '1.1',
    shortTitle: 'Pull Your 3 Free Credit Reports',
    beginnerExplanation:
      'Download your free Equifax, Experian, and TransUnion reports at AnnualCreditReport.com ($0, soft check). Checking them first lets you spot errors or high card balances before a lender pulls your credit.',
  },
  'step-check-mortgage-fico': {
    stepId: 'step-check-mortgage-fico',
    stepNumber: 1,
    code: '1.2',
    shortTitle: 'Check Your Mortgage FICO Scores',
    beginnerExplanation:
      'Mortgage lenders use classic FICO 2, 4, and 5 scores—not free bank app scores. Know your middle score now so you hit the 620–640+ floor required for Howard County and Maryland grants.',
  },
  'step-build-income-tax-vault': {
    stepId: 'step-build-income-tax-vault',
    stepNumber: 1,
    code: '1.3',
    shortTitle: 'Gather Tax Returns, W-2s & IDs',
    beginnerExplanation:
      'Save your last 2 years of federal tax returns, W-2s, 30 days of pay stubs, and family IDs into one folder. Having these PDFs ready prevents delays with lenders, counselors, and county reviewers.',
  },
  'step-verify-savings-reserves': {
    stepId: 'step-verify-savings-reserves',
    stepNumber: 1,
    code: '1.4',
    shortTitle: 'Verify Your Savings & Cash Reserve',
    beginnerExplanation:
      'Download your last 3 months of bank statements and confirm you have at least $1,000 for your personal contribution plus 1 month of estimated housing payments left in savings after closing.',
  },
  'step-gather-hoco-priority-docs': {
    stepId: 'step-gather-hoco-priority-docs',
    stepNumber: 1,
    code: '1.5',
    shortTitle: 'Collect Live/Work & Rent Proofs',
    beginnerExplanation:
      'Gather your Howard County lease, utility bills, or local employer letter plus 12 months of rent payment proof. These documents unlock Howard County MIHU priority placement and SDLP eligibility.',
  },
  'step-enroll-hud-course': {
    stepId: 'step-enroll-hud-course',
    stepNumber: 2,
    code: '2.1',
    shortTitle: 'Finish 6-Hour Homebuyer Class',
    beginnerExplanation:
      'Complete an approved 6-hour online or in-person HUD homebuyer education course (such as Framework, HomeView, or HOPE). Every Howard County and Maryland assistance program requires this foundation.',
  },
  'step-attend-mihu-orientation': {
    stepId: 'step-attend-mihu-orientation',
    stepNumber: 2,
    code: '2.2',
    shortTitle: 'Attend Free MIHU Orientation',
    beginnerExplanation:
      'Join Howard County DHCD’s free MIHU Orientation Workshop and save your attendance confirmation. This mandatory session walks through below-market home pricing and quarterly enrollment rules.',
  },
  'step-complete-hud-counseling': {
    stepId: 'step-complete-hud-counseling',
    stepNumber: 2,
    code: '2.3',
    shortTitle: 'Get 8-Hour Counseling Certificate',
    beginnerExplanation:
      'Complete your 2-hour 1-on-1 session with a HUD-approved counselor (such as MakingChange or CCCSMD) to receive your official 8-hour certificate, which stays valid for 12 months.',
  },
  'step-select-applicant-mode': {
    stepId: 'step-select-applicant-mode',
    stepNumber: 3,
    code: '3.1',
    shortTitle: 'Choose Single or Joint Application',
    beginnerExplanation:
      'Use the What-If simulator to decide whether one or both adults go on the mortgage before a lender pulls credit. Both adults’ incomes always count for Howard County caps, but Single mode can shield a lower credit score.',
  },
  'step-collect-january-w2-update': {
    stepId: 'step-collect-january-w2-update',
    stepNumber: 3,
    code: '3.2',
    shortTitle: 'Add January Pay Stubs & 2026 W-2s',
    beginnerExplanation:
      'As soon as January pay stubs and final 2026 W-2s arrive, add them to your document folder. Howard County requires current 30-day income proof before certifying your Q1 MIHU packet.',
  },
  'step-get-dual-lender-preapproval': {
    stepId: 'step-get-dual-lender-preapproval',
    stepNumber: 3,
    code: '3.3',
    shortTitle: 'Get Dual MMP + SDLP Pre-Approval',
    beginnerExplanation:
      'Apply with a lender certified by both Maryland MMP and Howard County SDLP so they run one credit pull and issue your pre-approval letter. A standard bank cannot reserve county or state grant funds.',
  },
  'step-confirm-mmp-dpa-stack': {
    stepId: 'step-confirm-mmp-dpa-stack',
    stepNumber: 4,
    code: '4.1',
    shortTitle: 'Lock Your Grant Stacking Plan',
    beginnerExplanation:
      'Have your dual-certified lender put your exact assistance numbers in writing—pairing Howard County’s $40,000 SDLP loan with your best Maryland MMP rate or $6,000–$8,500 state down payment option.',
  },
  'step-submit-mihu-january-packet': {
    stepId: 'step-submit-mihu-january-packet',
    stepNumber: 4,
    code: '4.2',
    shortTitle: 'Submit Q1 MIHU Packet by Jan 29',
    beginnerExplanation:
      'Upload your complete MIHU application packet to the Howard County portal before 4:00 PM on Friday, January 29, 2027. Complete packets enter the Q1 eligibility list without waiting until April.',
  },
  'step-activate-lottery-sdlp-reservation': {
    stepId: 'step-activate-lottery-sdlp-reservation',
    stepNumber: 4,
    code: '4.3',
    shortTitle: 'Activate MIHU Alerts & SDLP Hold',
    beginnerExplanation:
      'Turn on Howard County MIHU unit alerts and confirm your lender’s SDLP reservation checklist. Once you sign a purchase contract, your lender locks your $40,000+ county and state funds for closing.',
  },
};

export function getParentStepCopy(phaseId: string): ParentStepCopy {
  return (
    PARENT_STEP_COPY_BY_PHASE_ID[phaseId] ?? {
      phaseId,
      stepNumber: 1,
      shortTitle: 'Homebuyer Step',
      overviewHeadline: 'Complete This Homebuyer Step',
      overviewBody:
        'Follow each mini-step in order to keep your Howard County and Maryland assistance path on track.',
    }
  );
}

export function getMiniStepCopy(stepId: string): MiniStepCopy {
  return (
    MINI_STEP_COPY_BY_ID[stepId] ?? {
      stepId,
      stepNumber: 1,
      code: '1.1',
      shortTitle: stepId,
      beginnerExplanation: '',
    }
  );
}

export function getMiniStepCode(stepId: string): string {
  return MINI_STEP_COPY_BY_ID[stepId]?.code ?? '';
}

export function getNextSequentialMiniStep(
  currentStepId: string,
  computedSteps: ComputedStepNode[]
): ComputedStepNode | null {
  const orderedIds = STEPS.map((s) => s.step_id);
  const currentIdx = orderedIds.indexOf(currentStepId);
  if (currentIdx >= 0) {
    for (let i = currentIdx + 1; i < orderedIds.length; i++) {
      const candidate = computedSteps.find((n) => n.step_id === orderedIds[i]);
      if (candidate) {
        return candidate;
      }
    }
  }
  return null;
}

export type DeadlineHealthStatus = 'on-time' | 'approaching' | 'past-due';

export interface DeadlineHealthInfo {
  status: DeadlineHealthStatus;
  label: 'On Time' | 'Approaching Deadline' | 'Past Due';
  dueDateShort: string;
  dueDateIso: string;
  pillBg: string;
  pillColor: string;
  dotColor: string;
}

export function getStepDeadlineHealth(
  step: Step,
  isCompleted: boolean,
  referenceTodayIso?: string
): DeadlineHealthInfo {
  const dates = calculateStepDates(step);
  const todayIso =
    referenceTodayIso ?? new Date().toISOString().slice(0, 10);

  if (isCompleted) {
    return {
      status: 'on-time',
      label: 'On Time',
      dueDateShort: dates.dueDateShort,
      dueDateIso: dates.dueDateIso,
      pillBg: 'rgba(165, 214, 167, 0.28)',
      pillColor: '#1B4332',
      dotColor: '#2E7D32',
    };
  }

  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const dueMs = Date.parse(`${dates.dueDateIso}T00:00:00Z`);
  const diffDays = Math.round((dueMs - todayMs) / 86400000);

  if (diffDays < 0) {
    return {
      status: 'past-due',
      label: 'Past Due',
      dueDateShort: dates.dueDateShort,
      dueDateIso: dates.dueDateIso,
      pillBg: 'rgba(239, 68, 68, 0.12)',
      pillColor: '#991B1B',
      dotColor: '#DC2626',
    };
  }

  if (diffDays <= 7) {
    return {
      status: 'approaching',
      label: 'Approaching Deadline',
      dueDateShort: dates.dueDateShort,
      dueDateIso: dates.dueDateIso,
      pillBg: 'rgba(245, 158, 11, 0.14)',
      pillColor: '#92400E',
      dotColor: '#D97706',
    };
  }

  return {
    status: 'on-time',
    label: 'On Time',
    dueDateShort: dates.dueDateShort,
    dueDateIso: dates.dueDateIso,
    pillBg: 'rgba(165, 214, 167, 0.28)',
    pillColor: '#1B4332',
    dotColor: '#2E7D32',
  };
}
