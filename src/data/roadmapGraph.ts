/**
 * HoCo First-Home Navigator — Roadmap DAG, Reverse-Engineered Calendar & Guided Transition Engine
 *
 * Pure TypeScript module with zero external runtime dependencies beyond `data/programs_research.json`.
 * All date calculations operate strictly in UTC calendar days anchored to `meta.target_enrollment_deadline`
 * (`2027-01-31`) so local browser timezone offsets or DST transitions can never shift dates by 1 day.
 */

import rawContract from '../../data/programs_research.json';
import type {
  ApplicantMode,
  ComputedStepNode,
  DataContract,
  DagValidationResult,
  GuidedTransitionCopy,
  HouseholdProfileDefaults,
  MetaInfo,
  Phase,
  PhaseProgressSummary,
  PrerequisiteStatusEntry,
  Program,
  ProgressSummary,
  Step,
  StepCalendarDates,
  StepStatus,
  SwimlaneConfig,
  SwimlaneLane,
  WhatIfScenario,
} from '../types/dataContract';

// ============================================================================
// 1. Canonical Data Contract Accessors
// ============================================================================

export const CONTRACT_DATA: DataContract = rawContract as unknown as DataContract;

export const META: MetaInfo = CONTRACT_DATA.meta;

export const HOUSEHOLD_DEFAULTS: HouseholdProfileDefaults =
  CONTRACT_DATA.household_profile_defaults;

export const PHASES: readonly Phase[] = [...CONTRACT_DATA.phases].sort(
  (a, b) => a.order - b.order
);

export const STEPS: readonly Step[] = CONTRACT_DATA.steps;

export const PROGRAMS: readonly Program[] = CONTRACT_DATA.programs;

export const SWIMLANE_CONFIG: SwimlaneConfig = CONTRACT_DATA.swimlane_config;

export const WHAT_IF_SCENARIOS: readonly WhatIfScenario[] =
  CONTRACT_DATA.what_if_scenarios;

export const CRITICAL_PATH_STEP_IDS: readonly string[] =
  SWIMLANE_CONFIG.critical_path_step_ids;

export const CRITICAL_PATH_STEP_ID_SET: ReadonlySet<string> = new Set(
  CRITICAL_PATH_STEP_IDS
);

// Fast O(1) internal indexes
const PHASE_BY_ID: ReadonlyMap<string, Phase> = new Map(
  PHASES.map((phase) => [phase.phase_id, phase])
);

const LANE_BY_ID: ReadonlyMap<string, SwimlaneLane> = new Map(
  SWIMLANE_CONFIG.lanes.map((lane) => [lane.lane_id, lane])
);

const STEP_BY_ID: ReadonlyMap<string, Step> = new Map(
  STEPS.map((step) => [step.step_id, step])
);

const PROGRAM_BY_ID: ReadonlyMap<string, Program> = new Map(
  PROGRAMS.map((program) => [program.program_id, program])
);

export function getStepById(stepId: string): Step | undefined {
  return STEP_BY_ID.get(stepId);
}

export function getPhaseById(phaseId: string): Phase | undefined {
  return PHASE_BY_ID.get(phaseId);
}

export function getLaneById(laneId: string): SwimlaneLane | undefined {
  return LANE_BY_ID.get(laneId);
}

export function getProgramById(programId: string): Program | undefined {
  return PROGRAM_BY_ID.get(programId);
}

// ============================================================================
// 2. DAG Acyclicity & Referential Integrity Validation
// ============================================================================

/**
 * Validates that all `depends_on` edges across `STEPS` form a strict Directed Acyclic Graph (DAG)
 * with zero circular dependencies and zero broken phase, lane, or prerequisite references.
 */
export function validateDagAcyclicity(
  steps: readonly Step[] = STEPS
): DagValidationResult {
  const stepMap = new Map<string, Step>();
  for (const step of steps) {
    stepMap.set(step.step_id, step);
  }

  const missingDependencyRefs: Array<{
    stepId: string;
    missingPrerequisiteId: string;
  }> = [];
  const missingPhaseRefs: string[] = [];
  const missingLaneRefs: string[] = [];

  for (const step of steps) {
    if (!PHASE_BY_ID.has(step.phase_id)) {
      missingPhaseRefs.push(step.step_id);
    }
    if (!LANE_BY_ID.has(step.lane_id)) {
      missingLaneRefs.push(step.step_id);
    }
    for (const prereqId of step.depends_on) {
      if (!stepMap.has(prereqId)) {
        missingDependencyRefs.push({
          stepId: step.step_id,
          missingPrerequisiteId: prereqId,
        });
      }
    }
  }

  // 3-color DFS: 0 = unvisited, 1 = visiting (active recursion stack), 2 = visited
  const color = new Map<string, 0 | 1 | 2>();
  for (const step of steps) {
    color.set(step.step_id, 0);
  }

  const activeStack: string[] = [];
  const cyclePaths: string[][] = [];
  const topologicalOrder: string[] = [];

  function visit(stepId: string): void {
    const state = color.get(stepId) ?? 0;
    if (state === 2) {
      return;
    }
    if (state === 1) {
      const cycleStartIdx = activeStack.indexOf(stepId);
      const cycle =
        cycleStartIdx >= 0
          ? [...activeStack.slice(cycleStartIdx), stepId]
          : [stepId, stepId];
      cyclePaths.push(cycle);
      return;
    }

    color.set(stepId, 1);
    activeStack.push(stepId);

    const step = stepMap.get(stepId);
    if (step) {
      for (const prereqId of step.depends_on) {
        if (stepMap.has(prereqId)) {
          visit(prereqId);
        }
      }
    }

    activeStack.pop();
    color.set(stepId, 2);
    topologicalOrder.push(stepId);
  }

  const orderedInput = sortStepsCanonically(steps);
  for (const step of orderedInput) {
    if ((color.get(step.step_id) ?? 0) === 0) {
      visit(step.step_id);
    }
  }

  const hasCycle = cyclePaths.length > 0;
  const isValid =
    !hasCycle &&
    missingDependencyRefs.length === 0 &&
    missingPhaseRefs.length === 0 &&
    missingLaneRefs.length === 0 &&
    stepMap.size === steps.length;

  return {
    isValid,
    hasCycle,
    cyclePaths,
    missingDependencyRefs,
    missingPhaseRefs,
    missingLaneRefs,
    topologicalOrder,
  };
}

// ============================================================================
// 3. Timezone-Safe UTC Calendar & Reverse-Engineered Timeline Math
// ============================================================================

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const WEEKDAYS_SHORT = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
] as const;

export interface UtcDateParts {
  year: number;
  /** 1-indexed calendar month (`1` = January .. `12` = December). */
  month: number;
  /** 1-indexed day of month (`1`..`31`). */
  day: number;
  /** UTC day of week (`0` = Sunday .. `6` = Saturday). */
  weekday: number;
}

export function parseIsoDatePartsUtc(isoDate: string): UtcDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO calendar date "${isoDate}". Expected YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return {
    year: utcDate.getUTCFullYear(),
    month: utcDate.getUTCMonth() + 1,
    day: utcDate.getUTCDate(),
    weekday: utcDate.getUTCDay(),
  };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Subtracts `daysToSubtract` exact calendar days from `anchorIsoDate` (`YYYY-MM-DD`) in pure UTC,
 * returning an ISO `YYYY-MM-DD` string immune to local timezone offsets and daylight saving time.
 */
export function subtractCalendarDaysUtc(
  anchorIsoDate: string,
  daysToSubtract: number
): string {
  const { year, month, day } = parseIsoDatePartsUtc(anchorIsoDate);
  const shifted = new Date(Date.UTC(year, month - 1, day - daysToSubtract));
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(
    shifted.getUTCDate()
  )}`;
}

/** Formats `YYYY-MM-DD` as compact `MMM D` in UTC (e.g., `2027-01-29` -> `Jan 29`, `2027-01-03` -> `Jan 3`). */
export function formatIsoDateShort(isoDate: string): string {
  const { month, day } = parseIsoDatePartsUtc(isoDate);
  return `${MONTHS_SHORT[month - 1]} ${day}`;
}

/** Formats `YYYY-MM-DD` as `EEE, MMM D, YYYY` in UTC (e.g., `2027-01-29` -> `Fri, Jan 29, 2027`). */
export function formatIsoDateFull(isoDate: string): string {
  const { year, month, day, weekday } = parseIsoDatePartsUtc(isoDate);
  return `${WEEKDAYS_SHORT[weekday]}, ${MONTHS_SHORT[month - 1]} ${day}, ${year}`;
}

/**
 * Computes reverse-engineered target completion and practical start dates for a step,
 * anchored strictly to `meta.target_enrollment_deadline` (`2027-01-31`).
 */
export function calculateStepDates(
  step: Step,
  deadlineIso: string = META.target_enrollment_deadline
): StepCalendarDates {
  const daysBeforeDeadline = step.timeline.due_days_before_deadline;
  const durationDays = step.timeline.estimated_duration_days;

  const dueDateIso = subtractCalendarDaysUtc(deadlineIso, daysBeforeDeadline);
  const dueDateShort = formatIsoDateShort(dueDateIso);
  const dueDateFull = formatIsoDateFull(dueDateIso);

  const recommendedStartDateIso = subtractCalendarDaysUtc(
    dueDateIso,
    durationDays
  );
  const recommendedStartShort = formatIsoDateShort(recommendedStartDateIso);

  const isCriticalPath = CRITICAL_PATH_STEP_ID_SET.has(step.step_id);
  const isHardDeadline = step.timeline.is_hard_deadline;
  const isApproachingWindow = daysBeforeDeadline <= 7;

  const deadlineShort = formatIsoDateShort(deadlineIso);
  const cutoffSuffix = isHardDeadline ? ' · Hard Cutoff' : '';
  const targetBadgeLabel =
    daysBeforeDeadline === 0
      ? `Target: ${dueDateShort} · Goal Day${cutoffSuffix}`
      : `Target: ${dueDateShort} · ${daysBeforeDeadline}d before ${deadlineShort}${cutoffSuffix}`;

  return {
    dueDateIso,
    dueDateShort,
    dueDateFull,
    dueDateFormatted: dueDateShort,
    recommendedStartDateIso,
    recommendedStartShort,
    startDateIso: recommendedStartDateIso,
    daysBeforeDeadline,
    isCriticalPath,
    isHardDeadline,
    isApproachingWindow,
    targetBadgeLabel,
  };
}

// ============================================================================
// 4. Applicant Mode Filtering, Prerequisite & Lock/Unlock Helpers
// ============================================================================

function toCompletedSet(
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string>
): ReadonlySet<string> {
  return completedStepIds instanceof Set
    ? completedStepIds
    : new Set(completedStepIds);
}

function isStepApplicableToMode(
  step: Step,
  applicantMode: ApplicantMode
): boolean {
  if (step.applies_to_applicant_mode === 'all') {
    return true;
  }
  if (step.applies_to_applicant_mode === 'joint_only') {
    return applicantMode === 'joint_both_adults';
  }
  return (
    applicantMode === 'single_adult_1' || applicantMode === 'single_adult_2'
  );
}

function sortStepsCanonically(steps: readonly Step[]): Step[] {
  return [...steps].sort((a, b) => {
    const phaseOrderA = PHASE_BY_ID.get(a.phase_id)?.order ?? 999;
    const phaseOrderB = PHASE_BY_ID.get(b.phase_id)?.order ?? 999;
    if (phaseOrderA !== phaseOrderB) {
      return phaseOrderA - phaseOrderB;
    }
    return a.order_in_phase - b.order_in_phase;
  });
}

/**
 * Returns all checklist steps applicable to the active `applicantMode`,
 * sorted in canonical phase and intra-phase sequence.
 */
export function getApplicableSteps(
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step[] {
  return sortStepsCanonically(
    STEPS.filter((step) => isStepApplicableToMode(step, applicantMode))
  );
}

/**
 * Returns all unfinished direct prerequisite `Step` objects for `stepId`.
 * Non-applicable prerequisites for `applicantMode` (if any) are ignored.
 */
export function getUnmetPrerequisites(
  stepId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step[] {
  const step = STEP_BY_ID.get(stepId);
  if (!step) {
    return [];
  }
  const completed = toCompletedSet(completedStepIds);
  const unmet: Step[] = [];

  for (const prereqId of step.depends_on) {
    const prereqStep = STEP_BY_ID.get(prereqId);
    if (!prereqStep) {
      continue;
    }
    if (!isStepApplicableToMode(prereqStep, applicantMode)) {
      continue;
    }
    if (!completed.has(prereqStep.step_id)) {
      unmet.push(prereqStep);
    }
  }

  return unmet;
}

/**
 * Returns true if every applicable prerequisite in `step.depends_on` has been completed
 * (meaning the step is either `'unlocked'` or already `'completed'`).
 */
export function isStepUnlocked(
  stepId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): boolean {
  const step = STEP_BY_ID.get(stepId);
  if (!step) {
    return false;
  }
  return (
    getUnmetPrerequisites(stepId, completedStepIds, applicantMode).length === 0
  );
}

/**
 * Evaluates a step's tri-state lifecycle status: `'completed' | 'unlocked' | 'locked'`.
 */
export function getStepStatus(
  stepId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): StepStatus {
  const completed = toCompletedSet(completedStepIds);
  if (completed.has(stepId)) {
    return 'completed';
  }
  return isStepUnlocked(stepId, completed, applicantMode)
    ? 'unlocked'
    : 'locked';
}

/**
 * Resolves the DAG upward from a locked `stepId` via breadth-first traversal across unfinished
 * `depends_on` edges to locate the earliest unfinished prerequisite that is currently `'unlocked'`
 * (ordered by earliest calendar due date / `due_days_before_deadline` descending, then critical path,
 * then canonical phase order).
 *
 * Powers the Lock Modal's primary `Unlock` CTA so a single click always jumps straight to an
 * immediately actionable prerequisite step.
 */
export function getEarliestReadyPrerequisite(
  stepId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step | null {
  const targetStep = STEP_BY_ID.get(stepId);
  if (!targetStep) {
    return null;
  }

  const completed = toCompletedSet(completedStepIds);
  const directUnmet = getUnmetPrerequisites(stepId, completed, applicantMode);
  if (directUnmet.length === 0) {
    return null;
  }

  const visited = new Set<string>([stepId]);
  const queue: Step[] = [...directUnmet];
  const readyCandidates: Step[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current.step_id)) {
      continue;
    }
    visited.add(current.step_id);

    if (completed.has(current.step_id)) {
      continue;
    }

    const upstreamUnmet = getUnmetPrerequisites(
      current.step_id,
      completed,
      applicantMode
    );
    if (upstreamUnmet.length === 0) {
      // All of `current`'s prerequisites are satisfied -> immediately actionable!
      readyCandidates.push(current);
    } else {
      for (const upstream of upstreamUnmet) {
        if (!visited.has(upstream.step_id)) {
          queue.push(upstream);
        }
      }
    }
  }

  if (readyCandidates.length === 0) {
    return null;
  }

  readyCandidates.sort((a, b) => {
    // 1. Earliest calendar due date first (largest `due_days_before_deadline`)
    if (
      b.timeline.due_days_before_deadline !==
      a.timeline.due_days_before_deadline
    ) {
      return (
        b.timeline.due_days_before_deadline -
        a.timeline.due_days_before_deadline
      );
    }
    // 2. Critical-path tasks prioritized
    const aCrit = CRITICAL_PATH_STEP_ID_SET.has(a.step_id) ? 1 : 0;
    const bCrit = CRITICAL_PATH_STEP_ID_SET.has(b.step_id) ? 1 : 0;
    if (bCrit !== aCrit) {
      return bCrit - aCrit;
    }
    // 3. Canonical phase & step order
    const phaseA = PHASE_BY_ID.get(a.phase_id)?.order ?? 999;
    const phaseB = PHASE_BY_ID.get(b.phase_id)?.order ?? 999;
    if (phaseA !== phaseB) {
      return phaseA - phaseB;
    }
    return a.order_in_phase - b.order_in_phase;
  });

  return readyCandidates[0] ?? null;
}

/**
 * Returns any downstream steps that transitioned from `'locked'` to `'unlocked'` as a direct result
 * of marking `justCompletedStepId` complete (useful for `"Unlocked: {step.title}"` inline feedback).
 */
export function getNewlyUnlockedSteps(
  justCompletedStepId: string,
  previousCompletedStepIds: ReadonlyArray<string> | ReadonlySet<string>,
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step[] {
  const prevSet = toCompletedSet(previousCompletedStepIds);
  if (prevSet.has(justCompletedStepId)) {
    return [];
  }
  const nextSet = new Set(prevSet);
  nextSet.add(justCompletedStepId);

  const newlyUnlocked: Step[] = [];
  for (const step of getApplicableSteps(applicantMode)) {
    if (step.step_id === justCompletedStepId) {
      continue;
    }
    const wasStatus = getStepStatus(step.step_id, prevSet, applicantMode);
    const nowStatus = getStepStatus(step.step_id, nextSet, applicantMode);
    if (wasStatus === 'locked' && nowStatus === 'unlocked') {
      newlyUnlocked.push(step);
    }
  }
  return newlyUnlocked;
}

// ============================================================================
// 5. Enriched Computed Step Nodes & Progress Summaries
// ============================================================================

/**
 * Builds enriched `ComputedStepNode[]` for all steps applicable to `applicantMode`,
 * complete with status, reverse-engineered UTC dates, phase, swimlane lane, unmet prerequisites,
 * earliest actionable prerequisite, and critical-path flags.
 */
export function getComputedSteps(
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): ComputedStepNode[] {
  const completed = toCompletedSet(completedStepIds);
  const applicableSteps = getApplicableSteps(applicantMode);

  return applicableSteps.map((step) => {
    const phase = PHASE_BY_ID.get(step.phase_id) ?? PHASES[0]!;
    const lane =
      LANE_BY_ID.get(step.lane_id) ?? SWIMLANE_CONFIG.lanes[0]!;
    const status = getStepStatus(step.step_id, completed, applicantMode);
    const unmetPrerequisites = getUnmetPrerequisites(
      step.step_id,
      completed,
      applicantMode
    );
    const allPrerequisites: PrerequisiteStatusEntry[] = step.depends_on
      .map((prereqId) => STEP_BY_ID.get(prereqId))
      .filter(
        (prereq): prereq is Step =>
          prereq !== undefined &&
          isStepApplicableToMode(prereq, applicantMode)
      )
      .map((prereq) => ({
        step: prereq,
        status: getStepStatus(prereq.step_id, completed, applicantMode),
      }));

    const earliestReadyPrerequisite =
      status === 'locked'
        ? getEarliestReadyPrerequisite(step.step_id, completed, applicantMode)
        : null;

    const dates = calculateStepDates(step);

    return {
      ...step,
      ...dates,
      step,
      status,
      phase,
      lane,
      unmetPrerequisites,
      allPrerequisites,
      earliestReadyPrerequisite,
    };
  });
}

export function getComputedStepById(
  stepId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): ComputedStepNode | undefined {
  return getComputedSteps(completedStepIds, applicantMode).find(
    (node) => node.step_id === stepId
  );
}

/**
 * Computes `{ completed, total, percent }` plus phase metadata for a single phase,
 * strictly filtered by `applies_to_applicant_mode`.
 */
export function getPhaseProgress(
  phaseId: string,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): PhaseProgressSummary {
  const completed = toCompletedSet(completedStepIds);
  const phase = PHASE_BY_ID.get(phaseId);
  const phaseSteps = getApplicableSteps(applicantMode).filter(
    (step) => step.phase_id === phaseId
  );
  const total = phaseSteps.length;
  const completedCount = phaseSteps.filter((step) =>
    completed.has(step.step_id)
  ).length;
  const percent = total === 0 ? 100 : Math.round((completedCount / total) * 100);

  return {
    phaseId,
    title: phase?.title ?? phaseId,
    buttonLabel: phase?.button_label ?? phaseId,
    order: phase?.order ?? 0,
    completed: completedCount,
    total,
    percent,
  };
}

/**
 * Computes `PhaseProgressSummary[]` across all 4 phases in order.
 */
export function getAllPhasesProgress(
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): PhaseProgressSummary[] {
  return PHASES.map((phase) =>
    getPhaseProgress(phase.phase_id, completedStepIds, applicantMode)
  );
}

/**
 * Computes overall journey `{ completed, total, percent }` filtered by `applicantMode`.
 */
export function getOverallProgress(
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): ProgressSummary {
  const completed = toCompletedSet(completedStepIds);
  const applicableSteps = getApplicableSteps(applicantMode);
  const total = applicableSteps.length;
  const completedCount = applicableSteps.filter((step) =>
    completed.has(step.step_id)
  ).length;
  const percent = total === 0 ? 100 : Math.round((completedCount / total) * 100);

  return {
    completed: completedCount,
    total,
    percent,
  };
}

// ============================================================================
// 6. Topological & Sequential Step Traversal (`Next` / `Back`)
// ============================================================================

/**
 * Determines the next recommended `'unlocked'` (incomplete & ready) step after `currentStepId`.
 * - Searches forward in canonical journey order after `currentStepId` first.
 * - Wraps around to earlier unfinished `'unlocked'` steps if the user completed an out-of-order task.
 * - Returns `null` when all applicable steps are completed (or no other unlocked incomplete step exists).
 */
export function getNextRecommendedStep(
  currentStepId: string | null,
  completedStepIds: ReadonlyArray<string> | ReadonlySet<string> = [],
  applicantMode: ApplicantMode = 'joint_both_adults'
): Step | null {
  const completed = toCompletedSet(completedStepIds);
  const applicable = getApplicableSteps(applicantMode);
  if (applicable.length === 0) {
    return null;
  }

  const isActionableNext = (step: Step): boolean =>
    step.step_id !== currentStepId &&
    getStepStatus(step.step_id, completed, applicantMode) === 'unlocked';

  if (currentStepId === null) {
    return (
      applicable.find(
        (step) =>
          getStepStatus(step.step_id, completed, applicantMode) === 'unlocked'
      ) ?? null
    );
  }

  const currentIndex = applicable.findIndex(
    (step) => step.step_id === currentStepId
  );

  if (currentIndex >= 0) {
    for (let i = currentIndex + 1; i < applicable.length; i++) {
      const candidate = applicable[i]!;
      if (isActionableNext(candidate)) {
        return candidate;
      }
    }
  }

  // Wrap around from Step 1 to catch any skipped parallel unlocked tasks
  for (let i = 0; i < applicable.length; i++) {
    const candidate = applicable[i]!;
    if (isActionableNext(candidate)) {
      return candidate;
    }
  }

  return null;
}

/**
 * Returns the preceding step in canonical journey order for `← Back` navigation.
 * When `completedStepIds` is optionally supplied, skips any locked step so `Back` never lands on a locked view.
 */
export function getPreviousStep(
  currentStepId: string,
  applicantMode: ApplicantMode = 'joint_both_adults',
  completedStepIds?: ReadonlyArray<string> | ReadonlySet<string>
): Step | null {
  const applicable = getApplicableSteps(applicantMode);
  const currentIndex = applicable.findIndex(
    (step) => step.step_id === currentStepId
  );
  if (currentIndex <= 0) {
    return null;
  }

  if (!completedStepIds) {
    return applicable[currentIndex - 1] ?? null;
  }

  const completed = toCompletedSet(completedStepIds);
  for (let i = currentIndex - 1; i >= 0; i--) {
    const candidate = applicable[i]!;
    if (getStepStatus(candidate.step_id, completed, applicantMode) !== 'locked') {
      return candidate;
    }
  }

  return null;
}

// ============================================================================
// 7. Guided Transition Dynamic Copy Builder
// ============================================================================

const IMPERATIVE_LEAD_VERBS: ReadonlySet<string> = new Set([
  'activate',
  'add',
  'apply',
  'assemble',
  'attend',
  'book',
  'build',
  'check',
  'choose',
  'collect',
  'compare',
  'complete',
  'confirm',
  'decide',
  'download',
  'enroll',
  'file',
  'finish',
  'gather',
  'get',
  'have',
  'lock',
  'meet',
  'monitor',
  'obtain',
  'open',
  'pick',
  'prepare',
  'pull',
  'record',
  'register',
  'review',
  'save',
  'schedule',
  'secure',
  'select',
  'send',
  'set',
  'submit',
  'take',
  'update',
  'upload',
  'use',
  'verify',
]);

/**
 * Curated natural infinitive requirement clauses for steps whose `plain_english_summary`
 * begins with a declarative rule explanation rather than an imperative verb, ensuring
 * `"which requires you to [briefRequirement]"` reads like warm, effortless human guidance.
 */
const DECLARATIVE_STEP_INFINITIVE_CLAUSES: Readonly<Record<string, string>> = {
  'step-build-income-tax-vault':
    'gather 2 years of IRS Form 1040 tax returns, W-2s, 60 days of paystubs, and IDs for all household adults age 18+ (even if only one spouse goes on the mortgage loan)',
  'step-verify-savings-reserves':
    'save 3 months of complete PDF bank statements and confirm at least $1,000 for closing plus 1 month of estimated mortgage payment reserves in savings',
  'step-gather-hoco-priority-docs':
    'save your current signed lease, 12-month rent payment ledger, and Howard County residency or workplace proofs to earn MIHU lottery priority points',
  'step-collect-january-w2-update':
    'download your newly issued January 2027 paystubs, January bank statement, and final 2026 year-end W-2 income documents for both adults',
};

function lowercaseLeadingVerb(clause: string): string {
  const trimmed = clause.trim().replace(/[.!?]+$/, '').trim();
  if (trimmed.length === 0) {
    return trimmed;
  }
  const firstSpace = trimmed.indexOf(' ');
  const firstWord = firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace);
  // Preserve all-caps or mixed-case acronyms like "IRS", "HUD", "FICO", "MIHU"
  if (/^[A-Z0-9]{2,}$/.test(firstWord)) {
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function startsWithImperativeVerb(clause: string): boolean {
  const trimmed = clause.trim();
  const match = /^([A-Za-z]+)/.exec(trimmed);
  if (!match) {
    return false;
  }
  return IMPERATIVE_LEAD_VERBS.has(match[1]!.toLowerCase());
}

function trimSecondaryDashImperative(clause: string): string {
  // Cleanly trim secondary negative warning dashes such as " — do not take..."
  const dashIndex = clause.indexOf(' — ');
  if (dashIndex > 0) {
    return clause.slice(0, dashIndex).trim();
  }
  return clause;
}

/**
 * Extracts a grammatically natural lowercase infinitive clause suitable for following
 * `"which requires you to ..."` from any `Step`.
 */
export function formatBriefRequirementClause(step: Step): string {
  const curated = DECLARATIVE_STEP_INFINITIVE_CLAUSES[step.step_id];
  if (curated) {
    return curated;
  }

  const summary = step.plain_english_summary.trim();
  const sentences = summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // 1. Prefer a sentence in `plain_english_summary` that begins directly with an imperative verb
  for (const sentence of sentences) {
    if (startsWithImperativeVerb(sentence)) {
      return lowercaseLeadingVerb(trimSecondaryDashImperative(sentence));
    }
  }

  // 2. Check post-comma main clause when a sentence leads with a prepositional phrase ("With MIHU submitted..., set up...")
  for (const sentence of sentences) {
    const commaIdx = sentence.indexOf(',');
    if (commaIdx > 0 && commaIdx < sentence.length - 1) {
      const afterComma = sentence.slice(commaIdx + 1).trim();
      if (startsWithImperativeVerb(afterComma)) {
        return lowercaseLeadingVerb(trimSecondaryDashImperative(afterComma));
      }
    }
  }

  // 3. Fallback for arbitrary/custom Step objects: check first micro-step instruction or title
  const firstInstruction = step.how_to_complete[0]?.instruction?.trim() ?? '';
  if (startsWithImperativeVerb(firstInstruction)) {
    const firstSentence = firstInstruction.split(/(?<=[.!?])\s+/)[0] ?? firstInstruction;
    return lowercaseLeadingVerb(trimSecondaryDashImperative(firstSentence));
  }

  if (startsWithImperativeVerb(step.title)) {
    return lowercaseLeadingVerb(step.title);
  }

  return `complete ${lowercaseLeadingVerb(summary)}`;
}

/**
 * Builds the exact Guided Transition copy structure and full plain-English paragraph matching
 * the user-approved template in `docs/design_system.md` §8.1:
 *
 * `"Great! Now that we completed [Previous Step], let's move on to the next task. Next up is [Next Step Title], which requires you to [brief requirement]. Click the button below to start."`
 */
export function buildGuidedTransitionCopy(
  previousStep: Step | null,
  nextStep: Step,
  wasPreviousCompleted: boolean = true
): GuidedTransitionCopy {
  const briefRequirement = formatBriefRequirementClause(nextStep);
  const requirementPrefix = ', which requires you to ';
  const closingText = '. Click the button below to start.';

  if (previousStep) {
    if (!wasPreviousCompleted) {
      const openingText = 'Keeping ';
      const bridgeText =
        " open for later — let's switch to another unlocked task. Next up is ";
      const fullText = `${openingText}${previousStep.title}${bridgeText}${nextStep.title}${requirementPrefix}${briefRequirement}${closingText}`;

      return {
        previousStep,
        nextStep,
        previousStepTitle: previousStep.title,
        nextStepTitle: nextStep.title,
        briefRequirement,
        openingText,
        bridgeText,
        requirementPrefix,
        closingText,
        fullText,
        ctaLabel: 'Start',
        nextStepActionLabel: nextStep.one_word_action,
      };
    }

    const openingText = 'Great! Now that we completed ';
    const bridgeText = ", let's move on to the next task. Next up is ";
    const fullText = `${openingText}${previousStep.title}${bridgeText}${nextStep.title}${requirementPrefix}${briefRequirement}${closingText}`;

    return {
      previousStep,
      nextStep,
      previousStepTitle: previousStep.title,
      nextStepTitle: nextStep.title,
      briefRequirement,
      openingText,
      bridgeText,
      requirementPrefix,
      closingText,
      fullText,
      ctaLabel: 'Start',
      nextStepActionLabel: nextStep.one_word_action,
    };
  }

  const openingText = "Great! Let's begin your Howard County homebuying roadmap. ";
  const bridgeText = 'First up is ';
  const fullText = `${openingText}${bridgeText}${nextStep.title}${requirementPrefix}${briefRequirement}${closingText}`;

  return {
    previousStep: null,
    nextStep,
    previousStepTitle: null,
    nextStepTitle: nextStep.title,
    briefRequirement,
    openingText,
    bridgeText,
    requirementPrefix,
    closingText,
    fullText,
    ctaLabel: 'Start',
    nextStepActionLabel: nextStep.one_word_action,
  };
}
