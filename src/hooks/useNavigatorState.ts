import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  META,
  PHASES,
  STEPS,
  getAllPhasesProgress,
  getApplicableSteps,
  getComputedSteps,
  getNewlyUnlockedSteps,
  getNextRecommendedStep,
  getOverallProgress,
  getPhaseById,
  getPreviousStep,
  getStepById,
  getStepStatus,
} from '../data/roadmapGraph';
import {
  DEFAULT_HOUSEHOLD_INPUTS,
  compareAllApplicantModes,
  scaleHouseholdIncome,
} from '../engine/eligibilityEngine';
import {
  CREDIT_BOOSTER_SYNTHETIC_KEY,
  WAITING_PARTNER_SYNTHETIC_KEY,
  cloudRowToPersistedState,
  extractUserProfile,
  fetchCloudUserProgress,
  hasAnyGuestWork,
  hasNonDefaultHouseholdInputs,
  mergeGuestAndCloudStates,
  readGuestDirtyMeta,
  readLastSyncedUserId,
  resolveValidActiveStepId,
  sanitizeHouseholdInputs,
  sanitizeIndexMap,
  sortCompletedStepIdsCanonically,
  upsertCloudUserProgress,
  writeGuestDirtyMeta,
  writeLastSyncedUserId,
  type AuthenticatedUserProfile,
  type CloudSyncStatus,
} from '../lib/progressSync';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type {
  ApplicantModeComparisonResult,
  ComputedStepNode,
  HouseholdInputs,
  PersistedNavigatorState,
  PhaseProgressSummary,
  ProgressSummary,
  ScenarioEvaluationResult,
  Step,
} from '../types/dataContract';

export const NAVIGATOR_STORAGE_KEY = 'hoco_first_home_navigator_v1';

export function createInitialNavigatorState(): PersistedNavigatorState {
  const householdInputs = { ...DEFAULT_HOUSEHOLD_INPUTS };
  const activeStepId = resolveValidActiveStepId(
    null,
    [],
    householdInputs.applicantMode
  );
  return {
    schemaVersion: META.schema_version,
    activeStepId,
    completedStepIds: [],
    checkedMicroStepsByStepId: {},
    checkedDocumentsByStepId: {},
    householdInputs,
    updatedAtIso: new Date().toISOString(),
  };
}

function sanitizePersistedState(raw: unknown): PersistedNavigatorState {
  if (!raw || typeof raw !== 'object') {
    return createInitialNavigatorState();
  }
  const obj = raw as Partial<PersistedNavigatorState>;
  const householdInputs = sanitizeHouseholdInputs(obj.householdInputs);
  const completedStepIds = sortCompletedStepIdsCanonically(
    Array.isArray(obj.completedStepIds) ? obj.completedStepIds : []
  );

  const activeStepId = resolveValidActiveStepId(
    obj.activeStepId,
    completedStepIds,
    householdInputs.applicantMode
  );

  return {
    schemaVersion:
      typeof obj.schemaVersion === 'string'
        ? obj.schemaVersion
        : META.schema_version,
    activeStepId,
    completedStepIds,
    checkedMicroStepsByStepId: sanitizeIndexMap(obj.checkedMicroStepsByStepId),
    checkedDocumentsByStepId: sanitizeIndexMap(obj.checkedDocumentsByStepId),
    householdInputs,
    updatedAtIso:
      typeof obj.updatedAtIso === 'string'
        ? obj.updatedAtIso
        : new Date().toISOString(),
  };
}

function loadStateFromStorage(): PersistedNavigatorState {
  if (typeof window === 'undefined') {
    return createInitialNavigatorState();
  }
  try {
    const rawJson = window.localStorage.getItem(NAVIGATOR_STORAGE_KEY);
    if (!rawJson) {
      return createInitialNavigatorState();
    }
    const parsed: unknown = JSON.parse(rawJson);
    return sanitizePersistedState(parsed);
  } catch {
    return createInitialNavigatorState();
  }
}

export interface StepCompletionOutcome {
  newlyUnlockedSteps: Step[];
  nextStep: Step | null;
  completedPhaseTitle: string | null;
  completedPhaseOrder: number | null;
  totalPhasesCount: number;
}

export interface AuthActionResult {
  ok: boolean;
  message: string;
}

export interface UseNavigatorStateReturn {
  state: PersistedNavigatorState;
  computedSteps: ComputedStepNode[];
  activeStep: ComputedStepNode;
  overallProgress: ProgressSummary;
  phasesProgress: PhaseProgressSummary[];
  nextRecommendedStep: Step | null;
  previousStep: Step | null;
  scenarioComparison: ApplicantModeComparisonResult;
  activeScenario: ScenarioEvaluationResult;
  // Multi-User Authentication & Cloud Sync
  isCloudConfigured: boolean;
  authUser: AuthenticatedUserProfile | null;
  syncStatus: CloudSyncStatus;
  syncErrorMessage: string | null;
  lastSyncedAtIso: string | null;
  welcomeBackBannerStepTitle: string | null;
  hasLocalGuestWork: boolean;
  dismissWelcomeBackBanner: () => void;
  signInWithGoogle: () => Promise<AuthActionResult>;
  sendEmailMagicLink: (email: string) => Promise<AuthActionResult>;
  signInWithEmailPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signUpWithEmailPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  signOutUser: () => Promise<void>;
  syncNow: () => Promise<void>;
  // < 620 Credit Score Booster State & Actions
  isCreditBoosterActive: boolean;
  checkedBoosterSteps: number[];
  setUnder620ManualToggle: (enabled: boolean) => void;
  toggleBoosterStep: (index: number) => void;
  // Service-Provider Coach "Waiting on External Partner" State & Actions
  waitingStepIds: string[];
  setStepWaitingOnPartner: (stepId: string, waiting: boolean) => void;
  // Checklist & Household Actions
  setActiveStep: (stepId: string) => boolean;
  completeStep: (stepId: string) => StepCompletionOutcome;
  uncompleteStep: (stepId: string) => void;
  toggleMicroStep: (stepId: string, index: number) => void;
  toggleDocument: (stepId: string, index: number) => void;
  updateHouseholdInputs: (patch: Partial<HouseholdInputs>) => void;
  setScaledHouseholdIncome: (targetTotalHouseholdIncomeUsd: number) => void;
  resetHouseholdDefaults: () => void;
  exportProgressJson: () => void;
  importProgressJson: (file: File) => Promise<{ ok: boolean; message: string }>;
  resetProgress: () => void;
}

export function useNavigatorState(): UseNavigatorStateReturn {
  const [state, setState] = useState<PersistedNavigatorState>(
    loadStateFromStorage
  );
  const stateRef = useRef<PersistedNavigatorState>(state);
  stateRef.current = state;

  const [authUser, setAuthUser] = useState<AuthenticatedUserProfile | null>(
    null
  );
  const authUserRef = useRef<AuthenticatedUserProfile | null>(null);
  authUserRef.current = authUser;

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('guest');
  const [syncErrorMessage, setSyncErrorMessage] = useState<string | null>(null);
  const [lastSyncedAtIso, setLastSyncedAtIso] = useState<string | null>(null);
  const [welcomeBackBannerStepTitle, setWelcomeBackBannerStepTitle] = useState<
    string | null
  >(null);

  // Prevents auto-pushing stale local state while initial cloud fetch/merge is still running
  const hydratedUserIdRef = useRef<string | null>(null);
  const hydratingInFlightUserIdRef = useRef<string | null>(null);
  const suppressNextAutoPushRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<number | null>(null);

  // Persist to localStorage on every state update (Guest & Signed-In local cache)
  useEffect(() => {
    try {
      window.localStorage.setItem(NAVIGATOR_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private browsing errors cleanly
    }
  }, [state]);

  const markGuestActivity = useCallback(
    (kind: 'progress' | 'inputs') => {
      if (authUserRef.current) {
        return;
      }
      const existing = readGuestDirtyMeta();
      writeGuestDirtyMeta({
        hasGuestProgress: existing.hasGuestProgress || kind === 'progress',
        hasGuestInputChanges: existing.hasGuestInputChanges || kind === 'inputs',
      });
    },
    []
  );

  // Hydrate & reconcile Guest localStorage state with Cloud profile upon session load or sign-in
  const hydrateForAuthenticatedUser = useCallback(
    async (profile: AuthenticatedUserProfile) => {
      if (!supabase) {
        return;
      }
      if (
        hydratedUserIdRef.current === profile.id ||
        hydratingInFlightUserIdRef.current === profile.id
      ) {
        return;
      }

      hydratingInFlightUserIdRef.current = profile.id;
      setSyncStatus('hydrating');
      setSyncErrorMessage(null);

      const localSnapshot = stateRef.current;
      const previousOwnerId = readLastSyncedUserId();
      const storedGuestMeta = readGuestDirtyMeta();

      // Detect unsynced Guest work created while signed out (`previousOwnerId === null`)
      const isComingFromGuestSession = previousOwnerId === null;
      const inferredGuestMeta = {
        hasGuestProgress:
          isComingFromGuestSession &&
          (storedGuestMeta.hasGuestProgress || hasAnyGuestWork(localSnapshot)),
        hasGuestInputChanges:
          isComingFromGuestSession &&
          (storedGuestMeta.hasGuestInputChanges ||
            hasNonDefaultHouseholdInputs(localSnapshot.householdInputs)),
      };

      const { row: cloudRow, error: fetchError } = await fetchCloudUserProgress(
        profile.id
      );

      if (fetchError) {
        hydratingInFlightUserIdRef.current = null;
        setSyncStatus('error');
        setSyncErrorMessage(fetchError);
        return;
      }

      let resolvedState: PersistedNavigatorState;
      let shouldPushBackToCloud = false;

      if (!cloudRow) {
        // First-time cloud profile: migrate Guest progress (or fresh defaults) straight to cloud
        resolvedState = isComingFromGuestSession
          ? localSnapshot
          : createInitialNavigatorState();
        shouldPushBackToCloud = true;
      } else {
        const cloudState = cloudRowToPersistedState(cloudRow);
        if (
          isComingFromGuestSession &&
          (inferredGuestMeta.hasGuestProgress ||
            inferredGuestMeta.hasGuestInputChanges)
        ) {
          // Seamless Guest-to-Cloud union merge so zero Guest or Cloud work is lost
          resolvedState = mergeGuestAndCloudStates(
            localSnapshot,
            cloudState,
            inferredGuestMeta
          );
          shouldPushBackToCloud = true;
        } else {
          // Returning signed-in user opening on any phone or browser: restore saved cloud state
          resolvedState = cloudState;
          shouldPushBackToCloud = false;
        }
      }

      suppressNextAutoPushRef.current = !shouldPushBackToCloud;
      setState(resolvedState);
      writeLastSyncedUserId(profile.id);
      writeGuestDirtyMeta(null);
      hydratedUserIdRef.current = profile.id;
      hydratingInFlightUserIdRef.current = null;

      // Announce welcoming resume banner with the restored active step title
      const restoredStepTitle =
        getStepById(resolvedState.activeStepId)?.title ??
        STEPS[0]?.title ??
        'Step 1';
      setWelcomeBackBannerStepTitle(restoredStepTitle);

      if (shouldPushBackToCloud) {
        setSyncStatus('syncing');
        const { ok, updatedAtIso, error: pushErr } =
          await upsertCloudUserProgress(profile.id, resolvedState);
        if (ok) {
          setSyncStatus('synced');
          setLastSyncedAtIso(updatedAtIso);
          setSyncErrorMessage(null);
        } else {
          setSyncStatus('error');
          setSyncErrorMessage(pushErr);
        }
      } else {
        setSyncStatus('synced');
        setLastSyncedAtIso(resolvedState.updatedAtIso);
        setSyncErrorMessage(null);
      }
    },
    []
  );

  // Subscribe to Supabase Auth session lifecycle
  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    const resetLocalCacheForSignedOutSession = () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      hydratedUserIdRef.current = null;
      hydratingInFlightUserIdRef.current = null;
      writeLastSyncedUserId(null);
      writeGuestDirtyMeta(null);
      const cleanGuest = createInitialNavigatorState();
      try {
        window.localStorage.setItem(
          NAVIGATOR_STORAGE_KEY,
          JSON.stringify(cleanGuest)
        );
      } catch {
        // Ignore storage errors
      }
      setState(cleanGuest);
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) {
        return;
      }
      const user = data.session?.user ?? null;
      if (user) {
        const profile = extractUserProfile(user);
        setAuthUser(profile);
        void hydrateForAuthenticatedUser(profile);
      } else {
        if (readLastSyncedUserId() !== null) {
          // Previous authenticated session expired externally; wipe cached user data on shared browser
          resetLocalCacheForSignedOutSession();
        }
        setAuthUser(null);
        setSyncStatus('guest');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!isMounted) {
          return;
        }
        const user = session?.user ?? null;
        if (user) {
          const profile = extractUserProfile(user);
          setAuthUser(profile);
          if (
            event === 'SIGNED_IN' ||
            event === 'INITIAL_SESSION' ||
            hydratedUserIdRef.current !== profile.id
          ) {
            void hydrateForAuthenticatedUser(profile);
          }
        } else if (event === 'SIGNED_OUT') {
          resetLocalCacheForSignedOutSession();
          setAuthUser(null);
          setSyncStatus('guest');
          setSyncErrorMessage(null);
          setLastSyncedAtIso(null);
          setWelcomeBackBannerStepTitle(null);
        }
      }
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateForAuthenticatedUser]);

  // Debounced automatic background cloud sync whenever a signed-in user updates state
  useEffect(() => {
    const activeProfile = authUser;
    if (!supabase || !activeProfile) {
      return;
    }
    if (hydratedUserIdRef.current !== activeProfile.id) {
      return;
    }
    if (suppressNextAutoPushRef.current) {
      suppressNextAutoPushRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(async () => {
      debounceTimerRef.current = null;
      const { ok, updatedAtIso, error } = await upsertCloudUserProgress(
        activeProfile.id,
        stateRef.current
      );
      if (authUserRef.current?.id !== activeProfile.id) {
        return;
      }
      if (ok) {
        setSyncStatus('synced');
        setLastSyncedAtIso(updatedAtIso);
        setSyncErrorMessage(null);
      } else {
        setSyncStatus('error');
        setSyncErrorMessage(error);
      }
    }, 380);

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [state, authUser]);

  const dismissWelcomeBackBanner = useCallback(() => {
    setWelcomeBackBannerStepTitle(null);
  }, []);

  const syncNow = useCallback(async () => {
    const activeProfile = authUserRef.current;
    if (!supabase || !activeProfile) {
      return;
    }
    setSyncStatus('syncing');
    const { ok, updatedAtIso, error } = await upsertCloudUserProgress(
      activeProfile.id,
      stateRef.current
    );
    if (ok) {
      setSyncStatus('synced');
      setLastSyncedAtIso(updatedAtIso);
      setSyncErrorMessage(null);
    } else {
      setSyncStatus('error');
      setSyncErrorMessage(error);
    }
  }, []);

  // ==========================================================================
  // Multi-User Auth Actions (Google OAuth, Magic Link, Email + Password, Sign Out)
  // ==========================================================================

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return {
        ok: false,
        message:
          'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable Google Sign-In (see README.md).',
      };
    }
    const redirectTo =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true, message: 'Redirecting securely to Google…' };
  }, []);

  const sendEmailMagicLink = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (!supabase) {
        return {
          ok: false,
          message:
            'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable Email Magic Links (see README.md).',
        };
      }
      const emailRedirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: { emailRedirectTo },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return {
        ok: true,
        message: `Check ${cleanEmail} — click your sign-in link to sync across devices.`,
      };
    },
    []
  );

  const signInWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return {
          ok: false,
          message: 'Password must be at least 6 characters.',
        };
      }
      if (!supabase) {
        return {
          ok: false,
          message:
            'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable cloud accounts (see README.md).',
        };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      return { ok: true, message: 'Signed in and syncing your roadmap…' };
    },
    []
  );

  const signUpWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return {
          ok: false,
          message: 'Choose a password with at least 6 characters.',
        };
      }
      if (!supabase) {
        return {
          ok: false,
          message:
            'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable cloud accounts (see README.md).',
        };
      }
      const emailRedirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo },
      });
      if (error) {
        return { ok: false, message: error.message };
      }
      if (data.session) {
        return {
          ok: true,
          message: 'Account created — syncing your progress now.',
        };
      }
      return {
        ok: true,
        message: `Account created! Check ${cleanEmail} to confirm your email and finish syncing.`,
      };
    },
    []
  );

  const signOutUser = useCallback(async (): Promise<void> => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    // Flush latest state before signing out if already hydrated
    const activeProfile = authUserRef.current;
    if (
      supabase &&
      activeProfile &&
      hydratedUserIdRef.current === activeProfile.id
    ) {
      await upsertCloudUserProgress(activeProfile.id, stateRef.current);
    }

    hydratedUserIdRef.current = null;
    hydratingInFlightUserIdRef.current = null;
    writeLastSyncedUserId(null);
    writeGuestDirtyMeta(null);

    if (supabase) {
      await supabase.auth.signOut();
    }

    // Strictly isolate user data on shared browsers by clearing local device cache back to fresh Guest defaults
    const cleanGuest = createInitialNavigatorState();
    try {
      window.localStorage.setItem(
        NAVIGATOR_STORAGE_KEY,
        JSON.stringify(cleanGuest)
      );
    } catch {
      // Ignore storage errors
    }
    setAuthUser(null);
    setSyncStatus('guest');
    setSyncErrorMessage(null);
    setLastSyncedAtIso(null);
    setWelcomeBackBannerStepTitle(null);
    setState(cleanGuest);
  }, []);

  // ==========================================================================
  // Derived Computed Roadmap & Eligibility State
  // ==========================================================================

  const applicantMode = state.householdInputs.applicantMode;

  const computedSteps = useMemo(
    () => getComputedSteps(state.completedStepIds, applicantMode),
    [state.completedStepIds, applicantMode]
  );

  const activeStep = useMemo(() => {
    return (
      computedSteps.find((node) => node.step_id === state.activeStepId) ??
      computedSteps.find((node) => node.status !== 'locked') ??
      computedSteps[0]!
    );
  }, [computedSteps, state.activeStepId]);

  const overallProgress = useMemo(
    () => getOverallProgress(state.completedStepIds, applicantMode),
    [state.completedStepIds, applicantMode]
  );

  const phasesProgress = useMemo(
    () => getAllPhasesProgress(state.completedStepIds, applicantMode),
    [state.completedStepIds, applicantMode]
  );

  const nextRecommendedStep = useMemo(
    () =>
      getNextRecommendedStep(
        activeStep.step_id,
        state.completedStepIds,
        applicantMode
      ),
    [activeStep.step_id, state.completedStepIds, applicantMode]
  );

  const previousStep = useMemo(
    () =>
      getPreviousStep(
        activeStep.step_id,
        applicantMode,
        state.completedStepIds
      ),
    [activeStep.step_id, applicantMode, state.completedStepIds]
  );

  const scenarioComparison = useMemo(
    () => compareAllApplicantModes(state.householdInputs),
    [state.householdInputs]
  );

  const activeScenario = scenarioComparison.byMode[applicantMode];

  const hasLocalGuestWork = useMemo(
    () => !authUser && hasAnyGuestWork(state),
    [authUser, state]
  );

  const checkedBoosterSteps = useMemo(
    () => state.checkedMicroStepsByStepId[CREDIT_BOOSTER_SYNTHETIC_KEY] ?? [],
    [state.checkedMicroStepsByStepId]
  );

  const waitingStepIds = useMemo(() => {
    const indices =
      state.checkedMicroStepsByStepId[WAITING_PARTNER_SYNTHETIC_KEY] ?? [];
    const completedSet = new Set(state.completedStepIds);
    const ids: string[] = [];
    for (const idx of indices) {
      const sid = STEPS[idx]?.step_id;
      if (sid && !completedSet.has(sid)) {
        ids.push(sid);
      }
    }
    return ids;
  }, [state.checkedMicroStepsByStepId, state.completedStepIds]);

  const setStepWaitingOnPartner = useCallback(
    (stepId: string, waiting: boolean): void => {
      const stepIdx = STEPS.findIndex((s) => s.step_id === stepId);
      if (stepIdx < 0) {
        return;
      }
      if (waiting && stateRef.current.completedStepIds.includes(stepId)) {
        return;
      }
      markGuestActivity('progress');
      setState((prev) => {
        if (waiting && prev.completedStepIds.includes(stepId)) {
          return prev;
        }
        const existing =
          prev.checkedMicroStepsByStepId[WAITING_PARTNER_SYNTHETIC_KEY] ?? [];
        const nextIndices = waiting
          ? Array.from(new Set([...existing, stepIdx])).sort((a, b) => a - b)
          : existing.filter((i) => i !== stepIdx);
        const nextMap = { ...prev.checkedMicroStepsByStepId };
        if (nextIndices.length > 0) {
          nextMap[WAITING_PARTNER_SYNTHETIC_KEY] = nextIndices;
        } else {
          delete nextMap[WAITING_PARTNER_SYNTHETIC_KEY];
        }
        return {
          ...prev,
          checkedMicroStepsByStepId: nextMap,
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  // Derived 100% deterministically from evaluatedCreditScore < 620 so mode switches, resets, and cloud sync can never drift
  const isCreditBoosterActive = useMemo(
    () => activeScenario.evaluatedCreditScore < 620,
    [activeScenario.evaluatedCreditScore]
  );

  const previousFicoSnapshotRef = useRef<{ a1: number; a2: number } | null>(
    null
  );

  const setUnder620ManualToggle = useCallback(
    (enabled: boolean): void => {
      markGuestActivity('inputs');
      setState((prev) => {
        let nextInputs = { ...prev.householdInputs };
        const mode = prev.householdInputs.applicantMode;

        const computeEvalFico = (inp: HouseholdInputs): number =>
          inp.applicantMode === 'joint_both_adults'
            ? Math.min(inp.adult1MiddleFico, inp.adult2MiddleFico)
            : inp.applicantMode === 'single_adult_1'
            ? inp.adult1MiddleFico
            : inp.adult2MiddleFico;

        const currentEvalFico = computeEvalFico(nextInputs);

        if (enabled) {
          if (currentEvalFico >= 620) {
            previousFicoSnapshotRef.current = {
              a1: prev.householdInputs.adult1MiddleFico,
              a2: prev.householdInputs.adult2MiddleFico,
            };
            if (mode === 'single_adult_1') {
              nextInputs = sanitizeHouseholdInputs({
                ...nextInputs,
                adult1MiddleFico: 595,
              });
            } else {
              nextInputs = sanitizeHouseholdInputs({
                ...nextInputs,
                adult2MiddleFico: 595,
              });
            }
          }
        } else {
          if (previousFicoSnapshotRef.current) {
            nextInputs = sanitizeHouseholdInputs({
              ...nextInputs,
              adult1MiddleFico: previousFicoSnapshotRef.current.a1,
              adult2MiddleFico: previousFicoSnapshotRef.current.a2,
            });
            previousFicoSnapshotRef.current = null;
          }
          // Guarantee unchecking ALWAYS lifts the active mode's evaluated score >= 620 even after applicant mode switches
          if (computeEvalFico(nextInputs) < 620) {
            if (mode === 'single_adult_1') {
              nextInputs = sanitizeHouseholdInputs({
                ...nextInputs,
                adult1MiddleFico: Math.max(640, nextInputs.adult1MiddleFico),
              });
            } else if (mode === 'single_adult_2') {
              nextInputs = sanitizeHouseholdInputs({
                ...nextInputs,
                adult2MiddleFico: Math.max(640, nextInputs.adult2MiddleFico),
              });
            } else {
              nextInputs = sanitizeHouseholdInputs({
                ...nextInputs,
                adult1MiddleFico: Math.max(640, nextInputs.adult1MiddleFico),
                adult2MiddleFico: Math.max(640, nextInputs.adult2MiddleFico),
              });
            }
          }
        }

        return {
          ...prev,
          householdInputs: nextInputs,
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const toggleBoosterStep = useCallback(
    (index: number): void => {
      markGuestActivity('progress');
      setState((prev) => {
        const existing =
          prev.checkedMicroStepsByStepId[CREDIT_BOOSTER_SYNTHETIC_KEY] ?? [];
        const nextList = existing.includes(index)
          ? existing.filter((i) => i !== index)
          : [...existing, index].sort((a, b) => a - b);
        const nextMap = { ...prev.checkedMicroStepsByStepId };
        if (nextList.length > 0) {
          nextMap[CREDIT_BOOSTER_SYNTHETIC_KEY] = nextList;
        } else {
          delete nextMap[CREDIT_BOOSTER_SYNTHETIC_KEY];
        }
        return {
          ...prev,
          checkedMicroStepsByStepId: nextMap,
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  // ==========================================================================
  // Checklist & Household Mutations
  // ==========================================================================

  const setActiveStep = useCallback(
    (stepId: string): boolean => {
      const current = stateRef.current;
      const status = getStepStatus(
        stepId,
        current.completedStepIds,
        current.householdInputs.applicantMode
      );
      if (status === 'locked') {
        return false;
      }
      markGuestActivity('progress');
      setState((prev) => ({
        ...prev,
        activeStepId: stepId,
        updatedAtIso: new Date().toISOString(),
      }));
      return true;
    },
    [markGuestActivity]
  );

  const completeStep = useCallback(
    (stepId: string): StepCompletionOutcome => {
      const current = stateRef.current;
      const mode = current.householdInputs.applicantMode;
      const status = getStepStatus(stepId, current.completedStepIds, mode);
      if (status === 'locked') {
        return {
          newlyUnlockedSteps: [],
          nextStep: null,
          completedPhaseTitle: null,
          completedPhaseOrder: null,
          totalPhasesCount: PHASES.length,
        };
      }

      markGuestActivity('progress');

      const newlyUnlockedSteps = getNewlyUnlockedSteps(
        stepId,
        current.completedStepIds,
        mode
      );
      const wasAlreadyDone = current.completedStepIds.includes(stepId);
      const nextCompletedIds = wasAlreadyDone
        ? current.completedStepIds
        : [...current.completedStepIds, stepId];

      // Detect whether marking this step complete finished an entire phase (100%)
      let completedPhaseTitle: string | null = null;
      let completedPhaseOrder: number | null = null;
      const stepObj = getStepById(stepId);
      if (!wasAlreadyDone && stepObj) {
        const phaseSteps = getApplicableSteps(mode).filter(
          (s) => s.phase_id === stepObj.phase_id
        );
        const nextCompletedSet = new Set(nextCompletedIds);
        const isPhaseNowComplete =
          phaseSteps.length > 0 &&
          phaseSteps.every((s) => nextCompletedSet.has(s.step_id));
        if (isPhaseNowComplete) {
          const phaseMeta = getPhaseById(stepObj.phase_id);
          completedPhaseTitle = phaseMeta?.title ?? null;
          completedPhaseOrder = phaseMeta?.order ?? null;
        }
      }

      const nextStep = getNextRecommendedStep(stepId, nextCompletedIds, mode);
      const completedIdx = STEPS.findIndex((s) => s.step_id === stepId);

      setState((prev) => {
        const mergedCompleted = prev.completedStepIds.includes(stepId)
          ? prev.completedStepIds
          : [...prev.completedStepIds, stepId];

        // Automatically clear any "Waiting on External Partner" badge once the step is completed
        const nextMicroMap = { ...prev.checkedMicroStepsByStepId };
        const existingWaiting = nextMicroMap[WAITING_PARTNER_SYNTHETIC_KEY];
        if (existingWaiting && completedIdx >= 0) {
          const filteredWaiting = existingWaiting.filter(
            (i) => i !== completedIdx
          );
          if (filteredWaiting.length > 0) {
            nextMicroMap[WAITING_PARTNER_SYNTHETIC_KEY] = filteredWaiting;
          } else {
            delete nextMicroMap[WAITING_PARTNER_SYNTHETIC_KEY];
          }
        }

        return {
          ...prev,
          completedStepIds: sortCompletedStepIdsCanonically(mergedCompleted),
          checkedMicroStepsByStepId: nextMicroMap,
          activeStepId: nextStep ? nextStep.step_id : stepId,
          updatedAtIso: new Date().toISOString(),
        };
      });

      return {
        newlyUnlockedSteps,
        nextStep,
        completedPhaseTitle,
        completedPhaseOrder,
        totalPhasesCount: PHASES.length,
      };
    },
    [markGuestActivity]
  );

  const uncompleteStep = useCallback(
    (stepId: string): void => {
      markGuestActivity('progress');
      setState((prev) => {
        const filtered = prev.completedStepIds.filter((id) => id !== stepId);
        const validActive = resolveValidActiveStepId(
          stepId,
          filtered,
          prev.householdInputs.applicantMode
        );
        return {
          ...prev,
          completedStepIds: filtered,
          activeStepId: validActive,
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const toggleMicroStep = useCallback(
    (stepId: string, index: number): void => {
      markGuestActivity('progress');
      setState((prev) => {
        const existing = prev.checkedMicroStepsByStepId[stepId] ?? [];
        const nextList = existing.includes(index)
          ? existing.filter((i) => i !== index)
          : [...existing, index].sort((a, b) => a - b);
        return {
          ...prev,
          checkedMicroStepsByStepId: {
            ...prev.checkedMicroStepsByStepId,
            [stepId]: nextList,
          },
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const toggleDocument = useCallback(
    (stepId: string, index: number): void => {
      markGuestActivity('progress');
      setState((prev) => {
        const existing = prev.checkedDocumentsByStepId[stepId] ?? [];
        const nextList = existing.includes(index)
          ? existing.filter((i) => i !== index)
          : [...existing, index].sort((a, b) => a - b);
        return {
          ...prev,
          checkedDocumentsByStepId: {
            ...prev.checkedDocumentsByStepId,
            [stepId]: nextList,
          },
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const updateHouseholdInputs = useCallback(
    (patch: Partial<HouseholdInputs>): void => {
      markGuestActivity('inputs');
      setState((prev) => {
        const mergedInputs = sanitizeHouseholdInputs({
          ...prev.householdInputs,
          ...patch,
        });
        const validActive = resolveValidActiveStepId(
          prev.activeStepId,
          prev.completedStepIds,
          mergedInputs.applicantMode
        );
        return {
          ...prev,
          activeStepId: validActive,
          householdInputs: mergedInputs,
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const setScaledHouseholdIncome = useCallback(
    (targetTotalHouseholdIncomeUsd: number): void => {
      markGuestActivity('inputs');
      setState((prev) => {
        const scaled = scaleHouseholdIncome(
          prev.householdInputs,
          targetTotalHouseholdIncomeUsd
        );
        return {
          ...prev,
          householdInputs: sanitizeHouseholdInputs(scaled),
          updatedAtIso: new Date().toISOString(),
        };
      });
    },
    [markGuestActivity]
  );

  const resetHouseholdDefaults = useCallback((): void => {
    markGuestActivity('inputs');
    previousFicoSnapshotRef.current = null;
    setState((prev) => {
      const freshInputs = { ...DEFAULT_HOUSEHOLD_INPUTS };
      const validActive = resolveValidActiveStepId(
        prev.activeStepId,
        prev.completedStepIds,
        freshInputs.applicantMode
      );
      return {
        ...prev,
        activeStepId: validActive,
        householdInputs: freshInputs,
        updatedAtIso: new Date().toISOString(),
      };
    });
  }, [markGuestActivity]);

  const exportProgressJson = useCallback((): void => {
    const snapshot: PersistedNavigatorState = {
      ...stateRef.current,
      updatedAtIso: new Date().toISOString(),
    };
    const jsonText = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = snapshot.updatedAtIso.slice(0, 10);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `hoco-first-home-progress-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, []);

  const importProgressJson = useCallback(
    async (file: File): Promise<{ ok: boolean; message: string }> => {
      try {
        const rawText = await file.text();
        const parsed: unknown = JSON.parse(rawText);
        if (!parsed || typeof parsed !== 'object') {
          return {
            ok: false,
            message:
              'Invalid JSON backup file. Please choose a valid progress export.',
          };
        }
        const sanitized = sanitizePersistedState(parsed);
        markGuestActivity('progress');
        markGuestActivity('inputs');
        setState({
          ...sanitized,
          updatedAtIso: new Date().toISOString(),
        });
        return {
          ok: true,
          message: `Restored ${sanitized.completedStepIds.length} completed step${
            sanitized.completedStepIds.length === 1 ? '' : 's'
          } and household scenario settings.`,
        };
      } catch {
        return {
          ok: false,
          message:
            'Could not read JSON file. Please verify the file is valid JSON.',
        };
      }
    },
    [markGuestActivity]
  );

  const resetProgress = useCallback((): void => {
    const fresh = createInitialNavigatorState();
    writeGuestDirtyMeta(null);
    try {
      window.localStorage.removeItem(NAVIGATOR_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setState(fresh);
  }, []);

  return {
    state,
    computedSteps,
    activeStep,
    overallProgress,
    phasesProgress,
    nextRecommendedStep,
    previousStep,
    scenarioComparison,
    activeScenario,
    isCloudConfigured: isSupabaseConfigured,
    authUser,
    syncStatus,
    syncErrorMessage,
    lastSyncedAtIso,
    welcomeBackBannerStepTitle,
    hasLocalGuestWork,
    dismissWelcomeBackBanner,
    signInWithGoogle,
    sendEmailMagicLink,
    signInWithEmailPassword,
    signUpWithEmailPassword,
    signOutUser,
    syncNow,
    isCreditBoosterActive,
    checkedBoosterSteps,
    setUnder620ManualToggle,
    toggleBoosterStep,
    waitingStepIds,
    setStepWaitingOnPartner,
    setActiveStep,
    completeStep,
    uncompleteStep,
    toggleMicroStep,
    toggleDocument,
    updateHouseholdInputs,
    setScaledHouseholdIncome,
    resetHouseholdDefaults,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  };
}
