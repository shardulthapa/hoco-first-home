import type { User } from '@supabase/supabase-js';
import {
  META,
  STEPS,
  getApplicableSteps,
  getNextRecommendedStep,
  getStepStatus,
} from '../data/roadmapGraph';
import {
  DEFAULT_HOUSEHOLD_INPUTS,
  scaleHouseholdIncome,
} from '../engine/eligibilityEngine';
import type {
  ApplicantMode,
  HouseholdInputs,
  PersistedNavigatorState,
} from '../types/dataContract';
import { supabase } from './supabaseClient';

export const USER_PROGRESS_TABLE = 'user_progress';
export const LAST_SYNCED_USER_STORAGE_KEY = 'hoco_navigator_synced_user_v1';
export const GUEST_DIRTY_META_STORAGE_KEY = 'hoco_navigator_guest_meta_v1';
export const CREDIT_BOOSTER_SYNTHETIC_KEY = '__credit_booster_steps__';
export const WAITING_PARTNER_SYNTHETIC_KEY = '__waiting_partner_steps__';

export interface CloudUserProgressRow {
  user_id: string;
  completed_step_ids: string[];
  active_step_id: string;
  household_income: number;
  applicant_mode: ApplicantMode;
  household_inputs: Partial<HouseholdInputs> | null;
  checked_micro_steps: Record<string, number[]> | null;
  checked_documents: Record<string, number[]> | null;
  schema_version: string | null;
  updated_at: string;
}

export interface GuestDirtyMeta {
  hasGuestProgress: boolean;
  hasGuestInputChanges: boolean;
}

export interface AuthenticatedUserProfile {
  id: string;
  email: string;
  displayName: string;
  initials: string;
  avatarUrl: string | null;
  provider: string;
}

export type CloudSyncStatus =
  | 'guest'
  | 'hydrating'
  | 'syncing'
  | 'synced'
  | 'error';

const VALID_STEP_IDS = new Set<string>(STEPS.map((s) => s.step_id));
const ALLOWED_INDEX_MAP_KEYS = new Set<string>([
  ...STEPS.map((s) => s.step_id),
  CREDIT_BOOSTER_SYNTHETIC_KEY,
  WAITING_PARTNER_SYNTHETIC_KEY,
]);
const CANONICAL_STEP_ORDER = new Map<string, number>(
  STEPS.map((s, idx) => [s.step_id, idx])
);
const VALID_APPLICANT_MODES: ReadonlySet<ApplicantMode> =
  new Set<ApplicantMode>([
    'joint_both_adults',
    'single_adult_1',
    'single_adult_2',
  ]);

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  const num =
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeIndexMap(raw: unknown): Record<string, number[]> {
  if (!raw || typeof raw !== 'object') {
    return {};
  }
  const clean: Record<string, number[]> = {};
  for (const [stepId, indices] of Object.entries(
    raw as Record<string, unknown>
  )) {
    if (!ALLOWED_INDEX_MAP_KEYS.has(stepId) || !Array.isArray(indices)) {
      continue;
    }
    const validNums = Array.from(
      new Set(
        indices.filter(
          (idx): idx is number =>
            typeof idx === 'number' &&
            Number.isInteger(idx) &&
            idx >= 0 &&
            idx < 50
        )
      )
    ).sort((a, b) => a - b);
    if (validNums.length > 0) {
      clean[stepId] = validNums;
    }
  }
  return clean;
}

export function sanitizeHouseholdInputs(raw: unknown): HouseholdInputs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_HOUSEHOLD_INPUTS };
  }
  const obj = raw as Partial<HouseholdInputs>;
  const mode: ApplicantMode =
    typeof obj.applicantMode === 'string' &&
    VALID_APPLICANT_MODES.has(obj.applicantMode as ApplicantMode)
      ? (obj.applicantMode as ApplicantMode)
      : DEFAULT_HOUSEHOLD_INPUTS.applicantMode;

  return {
    adult1IncomeUsd: Math.round(
      clampNumber(
        obj.adult1IncomeUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult1IncomeUsd,
        0,
        300000
      )
    ),
    adult2IncomeUsd: Math.round(
      clampNumber(
        obj.adult2IncomeUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult2IncomeUsd,
        0,
        300000
      )
    ),
    adult1MiddleFico: Math.round(
      clampNumber(
        obj.adult1MiddleFico,
        DEFAULT_HOUSEHOLD_INPUTS.adult1MiddleFico,
        300,
        850
      )
    ),
    adult2MiddleFico: Math.round(
      clampNumber(
        obj.adult2MiddleFico,
        DEFAULT_HOUSEHOLD_INPUTS.adult2MiddleFico,
        300,
        850
      )
    ),
    adult1MonthlyDebtUsd: Math.round(
      clampNumber(
        obj.adult1MonthlyDebtUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult1MonthlyDebtUsd,
        0,
        25000
      )
    ),
    adult2MonthlyDebtUsd: Math.round(
      clampNumber(
        obj.adult2MonthlyDebtUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult2MonthlyDebtUsd,
        0,
        25000
      )
    ),
    adult1StudentLoanUsd: Math.round(
      clampNumber(
        obj.adult1StudentLoanUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult1StudentLoanUsd,
        0,
        500000
      )
    ),
    adult2StudentLoanUsd: Math.round(
      clampNumber(
        obj.adult2StudentLoanUsd,
        DEFAULT_HOUSEHOLD_INPUTS.adult2StudentLoanUsd,
        0,
        500000
      )
    ),
    applicantMode: mode,
  };
}

export function sortCompletedStepIdsCanonically(
  ids: readonly string[]
): string[] {
  return Array.from(
    new Set(ids.filter((id) => typeof id === 'string' && VALID_STEP_IDS.has(id)))
  ).sort(
    (a, b) =>
      (CANONICAL_STEP_ORDER.get(a) ?? 999) -
      (CANONICAL_STEP_ORDER.get(b) ?? 999)
  );
}

export function resolveValidActiveStepId(
  candidateStepId: unknown,
  completedStepIds: readonly string[],
  applicantMode: ApplicantMode
): string {
  const applicable = getApplicableSteps(applicantMode);
  const firstFallbackId = applicable[0]?.step_id ?? STEPS[0]!.step_id;

  if (
    typeof candidateStepId === 'string' &&
    applicable.some((s) => s.step_id === candidateStepId) &&
    getStepStatus(candidateStepId, completedStepIds, applicantMode) !== 'locked'
  ) {
    return candidateStepId;
  }

  const nextUnlocked = getNextRecommendedStep(
    null,
    completedStepIds,
    applicantMode
  );
  return nextUnlocked?.step_id ?? firstFallbackId;
}

export function hasNonDefaultHouseholdInputs(inputs: HouseholdInputs): boolean {
  return (
    inputs.adult1IncomeUsd !== DEFAULT_HOUSEHOLD_INPUTS.adult1IncomeUsd ||
    inputs.adult2IncomeUsd !== DEFAULT_HOUSEHOLD_INPUTS.adult2IncomeUsd ||
    inputs.adult1MiddleFico !== DEFAULT_HOUSEHOLD_INPUTS.adult1MiddleFico ||
    inputs.adult2MiddleFico !== DEFAULT_HOUSEHOLD_INPUTS.adult2MiddleFico ||
    inputs.adult1MonthlyDebtUsd !==
      DEFAULT_HOUSEHOLD_INPUTS.adult1MonthlyDebtUsd ||
    inputs.adult2MonthlyDebtUsd !==
      DEFAULT_HOUSEHOLD_INPUTS.adult2MonthlyDebtUsd ||
    inputs.adult1StudentLoanUsd !==
      DEFAULT_HOUSEHOLD_INPUTS.adult1StudentLoanUsd ||
    inputs.adult2StudentLoanUsd !==
      DEFAULT_HOUSEHOLD_INPUTS.adult2StudentLoanUsd ||
    inputs.applicantMode !== DEFAULT_HOUSEHOLD_INPUTS.applicantMode
  );
}

export function hasAnyGuestWork(state: PersistedNavigatorState): boolean {
  const firstDefaultStep = STEPS[0]?.step_id ?? 'step-pull-credit-reports';
  const hasChecklistChecks =
    state.completedStepIds.length > 0 ||
    Object.keys(state.checkedMicroStepsByStepId).length > 0 ||
    Object.keys(state.checkedDocumentsByStepId).length > 0 ||
    state.activeStepId !== firstDefaultStep;
  return hasChecklistChecks || hasNonDefaultHouseholdInputs(state.householdInputs);
}

export function extractUserProfile(user: User): AuthenticatedUserProfile {
  const email = user.email ?? '';
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === 'string' && meta.name.trim()
      ? meta.name.trim()
      : '';

  const avatarUrl =
    typeof meta.avatar_url === 'string' && meta.avatar_url.trim()
      ? meta.avatar_url.trim()
      : typeof meta.picture === 'string' && meta.picture.trim()
      ? meta.picture.trim()
      : null;

  const displayName = fullName || (email.split('@')[0] ?? 'Homebuyer');

  let initials = 'HB';
  if (fullName) {
    const parts = fullName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      initials = `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
    } else if (parts[0]) {
      initials = parts[0].slice(0, 2).toUpperCase();
    }
  } else if (email) {
    const handle = email.split('@')[0] ?? '';
    const segments = handle.split(/[._-]+/).filter(Boolean);
    if (segments.length >= 2) {
      initials = `${segments[0]![0] ?? ''}${segments[1]![0] ?? ''}`.toUpperCase();
    } else if (handle.length > 0) {
      initials = handle.slice(0, 2).toUpperCase();
    }
  }

  const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>;
  const provider =
    typeof appMeta.provider === 'string' ? appMeta.provider : 'email';

  return {
    id: user.id,
    email,
    displayName,
    initials,
    avatarUrl,
    provider,
  };
}

export function cloudRowToPersistedState(
  row: CloudUserProgressRow
): PersistedNavigatorState {
  const hasDetailedInputs =
    row.household_inputs &&
    typeof row.household_inputs === 'object' &&
    typeof row.household_inputs.adult1IncomeUsd === 'number';

  let householdInputs = sanitizeHouseholdInputs({
    ...(hasDetailedInputs ? row.household_inputs : DEFAULT_HOUSEHOLD_INPUTS),
    applicantMode: row.applicant_mode,
  });

  if (
    !hasDetailedInputs &&
    typeof row.household_income === 'number' &&
    Number.isFinite(row.household_income)
  ) {
    householdInputs = sanitizeHouseholdInputs({
      ...scaleHouseholdIncome(DEFAULT_HOUSEHOLD_INPUTS, row.household_income),
      applicantMode: row.applicant_mode,
    });
  }

  const completedStepIds = sortCompletedStepIdsCanonically(
    Array.isArray(row.completed_step_ids) ? row.completed_step_ids : []
  );

  const activeStepId = resolveValidActiveStepId(
    row.active_step_id,
    completedStepIds,
    householdInputs.applicantMode
  );

  return {
    schemaVersion:
      typeof row.schema_version === 'string' && row.schema_version
        ? row.schema_version
        : META.schema_version,
    activeStepId,
    completedStepIds,
    checkedMicroStepsByStepId: sanitizeIndexMap(row.checked_micro_steps),
    checkedDocumentsByStepId: sanitizeIndexMap(row.checked_documents),
    householdInputs,
    updatedAtIso:
      typeof row.updated_at === 'string' && row.updated_at
        ? row.updated_at
        : new Date().toISOString(),
  };
}

export function persistedStateToCloudPayload(
  userId: string,
  state: PersistedNavigatorState
): CloudUserProgressRow {
  const totalHouseholdIncome = Math.round(
    Math.max(0, state.householdInputs.adult1IncomeUsd) +
      Math.max(0, state.householdInputs.adult2IncomeUsd)
  );
  const nowIso = new Date().toISOString();

  return {
    user_id: userId,
    completed_step_ids: sortCompletedStepIdsCanonically(state.completedStepIds),
    active_step_id: state.activeStepId,
    household_income: totalHouseholdIncome,
    applicant_mode: state.householdInputs.applicantMode,
    household_inputs: state.householdInputs,
    checked_micro_steps: state.checkedMicroStepsByStepId,
    checked_documents: state.checkedDocumentsByStepId,
    schema_version: state.schemaVersion || META.schema_version,
    updated_at: nowIso,
  };
}

function unionIndexMaps(
  a: Record<string, number[]>,
  b: Record<string, number[]>
): Record<string, number[]> {
  const merged: Record<string, number[]> = {};
  const allKeys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const stepId of allKeys) {
    if (!ALLOWED_INDEX_MAP_KEYS.has(stepId)) {
      continue;
    }
    const combined = Array.from(
      new Set([...(a[stepId] ?? []), ...(b[stepId] ?? [])])
    ).sort((x, y) => x - y);
    if (combined.length > 0) {
      merged[stepId] = combined;
    }
  }
  return merged;
}

/**
 * Merges unsynced Guest (`localStorage`) progress into an existing Cloud user profile
 * so zero completed steps, checked micro-steps/documents, income slider settings, or
 * Single-vs-Joint choices are ever lost when a Guest signs in.
 */
export function mergeGuestAndCloudStates(
  guestState: PersistedNavigatorState,
  cloudState: PersistedNavigatorState,
  guestDirtyMeta: GuestDirtyMeta
): PersistedNavigatorState {
  const mergedCompleted = sortCompletedStepIdsCanonically([
    ...cloudState.completedStepIds,
    ...guestState.completedStepIds,
  ]);

  const mergedMicroSteps = unionIndexMaps(
    cloudState.checkedMicroStepsByStepId,
    guestState.checkedMicroStepsByStepId
  );

  // Strip any waiting-on-partner flag for steps that are now completed in the merged union
  const rawWaitingIndices = mergedMicroSteps[WAITING_PARTNER_SYNTHETIC_KEY];
  if (rawWaitingIndices) {
    const mergedCompletedSet = new Set(mergedCompleted);
    const activeWaitingIndices = rawWaitingIndices.filter((idx) => {
      const stepId = STEPS[idx]?.step_id;
      return Boolean(stepId && !mergedCompletedSet.has(stepId));
    });
    if (activeWaitingIndices.length > 0) {
      mergedMicroSteps[WAITING_PARTNER_SYNTHETIC_KEY] = activeWaitingIndices;
    } else {
      delete mergedMicroSteps[WAITING_PARTNER_SYNTHETIC_KEY];
    }
  }

  const mergedDocuments = unionIndexMaps(
    cloudState.checkedDocumentsByStepId,
    guestState.checkedDocumentsByStepId
  );

  const preferGuestInputs =
    guestDirtyMeta.hasGuestInputChanges ||
    (hasNonDefaultHouseholdInputs(guestState.householdInputs) &&
      !hasNonDefaultHouseholdInputs(cloudState.householdInputs));

  const mergedInputs = preferGuestInputs
    ? sanitizeHouseholdInputs(guestState.householdInputs)
    : sanitizeHouseholdInputs(cloudState.householdInputs);

  // Pick the active step: if cloud or guest points to an incomplete unlocked step, prefer the further-along valid step
  const cloudCandidateOrder = CANONICAL_STEP_ORDER.get(cloudState.activeStepId) ?? -1;
  const guestCandidateOrder = CANONICAL_STEP_ORDER.get(guestState.activeStepId) ?? -1;

  const cloudActiveIncomplete =
    !mergedCompleted.includes(cloudState.activeStepId) &&
    getStepStatus(
      cloudState.activeStepId,
      mergedCompleted,
      mergedInputs.applicantMode
    ) === 'unlocked';

  const guestActiveIncomplete =
    !mergedCompleted.includes(guestState.activeStepId) &&
    getStepStatus(
      guestState.activeStepId,
      mergedCompleted,
      mergedInputs.applicantMode
    ) === 'unlocked';

  let candidateActive: string | null = null;
  if (guestDirtyMeta.hasGuestProgress && guestActiveIncomplete && cloudActiveIncomplete) {
    candidateActive =
      guestCandidateOrder >= cloudCandidateOrder
        ? guestState.activeStepId
        : cloudState.activeStepId;
  } else if (cloudActiveIncomplete) {
    candidateActive = cloudState.activeStepId;
  } else if (guestActiveIncomplete) {
    candidateActive = guestState.activeStepId;
  } else {
    candidateActive =
      getNextRecommendedStep(null, mergedCompleted, mergedInputs.applicantMode)
        ?.step_id ?? cloudState.activeStepId;
  }

  const activeStepId = resolveValidActiveStepId(
    candidateActive,
    mergedCompleted,
    mergedInputs.applicantMode
  );

  return {
    schemaVersion: META.schema_version,
    activeStepId,
    completedStepIds: mergedCompleted,
    checkedMicroStepsByStepId: mergedMicroSteps,
    checkedDocumentsByStepId: mergedDocuments,
    householdInputs: mergedInputs,
    updatedAtIso: new Date().toISOString(),
  };
}

// ============================================================================
// Storage Metadata Helpers & Supabase RLS Queries
// ============================================================================

export function readLastSyncedUserId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage.getItem(LAST_SYNCED_USER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeLastSyncedUserId(userId: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (userId) {
      window.localStorage.setItem(LAST_SYNCED_USER_STORAGE_KEY, userId);
    } else {
      window.localStorage.removeItem(LAST_SYNCED_USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function readGuestDirtyMeta(): GuestDirtyMeta {
  if (typeof window === 'undefined') {
    return { hasGuestProgress: false, hasGuestInputChanges: false };
  }
  try {
    const raw = window.localStorage.getItem(GUEST_DIRTY_META_STORAGE_KEY);
    if (!raw) {
      return { hasGuestProgress: false, hasGuestInputChanges: false };
    }
    const parsed = JSON.parse(raw) as Partial<GuestDirtyMeta>;
    return {
      hasGuestProgress: Boolean(parsed.hasGuestProgress),
      hasGuestInputChanges: Boolean(parsed.hasGuestInputChanges),
    };
  } catch {
    return { hasGuestProgress: false, hasGuestInputChanges: false };
  }
}

export function writeGuestDirtyMeta(meta: GuestDirtyMeta | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if (meta && (meta.hasGuestProgress || meta.hasGuestInputChanges)) {
      window.localStorage.setItem(
        GUEST_DIRTY_META_STORAGE_KEY,
        JSON.stringify(meta)
      );
    } else {
      window.localStorage.removeItem(GUEST_DIRTY_META_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Fetches ONLY the authenticated user's row (`user_id = userId`), enforced both in query filter
 * and at the PostgreSQL engine level via Row-Level Security (`(select auth.uid()) = user_id`).
 */
export async function fetchCloudUserProgress(
  userId: string
): Promise<{ row: CloudUserProgressRow | null; error: string | null }> {
  if (!supabase) {
    return { row: null, error: null };
  }
  const { data, error } = await supabase
    .from(USER_PROGRESS_TABLE)
    .select(
      'user_id, completed_step_ids, active_step_id, household_income, applicant_mode, household_inputs, checked_micro_steps, checked_documents, schema_version, updated_at'
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { row: null, error: error.message };
  }
  return { row: (data as CloudUserProgressRow | null) ?? null, error: null };
}

/**
 * Upserts ONLY the authenticated user's progress record (`onConflict: 'user_id'`),
 * strictly isolated by PostgreSQL RLS (`with check ((select auth.uid()) = user_id)`).
 */
export async function upsertCloudUserProgress(
  userId: string,
  state: PersistedNavigatorState
): Promise<{ ok: boolean; updatedAtIso: string; error: string | null }> {
  const payload = persistedStateToCloudPayload(userId, state);
  if (!supabase) {
    return { ok: false, updatedAtIso: payload.updated_at, error: 'Cloud sync is not configured.' };
  }

  const { error } = await supabase
    .from(USER_PROGRESS_TABLE)
    .upsert(payload, { onConflict: 'user_id' });

  if (error) {
    return { ok: false, updatedAtIso: payload.updated_at, error: error.message };
  }
  return { ok: true, updatedAtIso: payload.updated_at, error: null };
}
