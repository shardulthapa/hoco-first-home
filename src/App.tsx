import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findParallelMomentumStep } from './data/coachGuidance';
import { PHASES } from './data/roadmapGraph';
import { getNextSequentialMiniStep } from './data/uxCopy';
import { useNavigatorState } from './hooks/useNavigatorState';
import type { ApplicantMode } from './types/dataContract';
import { AuthModal } from './components/AuthModal';
import { MiniStepFocusPage } from './components/MiniStepFocusPage';
import { MiniStepsListPage } from './components/MiniStepsListPage';
import { Navbar, type ActiveMainView } from './components/Navbar';
import { ObjectivePage } from './components/ObjectivePage';
import { ParentStepOverviewPage } from './components/ParentStepOverviewPage';
import { ProgressDeadlinesPage } from './components/ProgressDeadlinesPage';
import { ScenariosDrawer } from './components/ScenariosDrawer';
import { StepsHubPage } from './components/StepsHubPage';
import { SwimlaneRoadmap } from './components/SwimlaneRoadmap';

const WELCOME_SEEN_STORAGE_KEY = 'hoco_welcome_seen_v1';

function readWelcomeSeenFlag(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(WELCOME_SEEN_STORAGE_KEY) === '1'
    );
  } catch {
    return false;
  }
}

function markWelcomeSeenFlag(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WELCOME_SEEN_STORAGE_KEY, '1');
    }
  } catch {
    // Ignore private-mode storage errors
  }
}

export const App: React.FC = () => {
  const {
    state,
    computedSteps,
    activeStep,
    overallProgress,
    phasesProgress,
    scenarioComparison,
    activeScenario,
    isCloudConfigured,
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
    updateHouseholdInputs,
    setScaledHouseholdIncome,
    resetHouseholdDefaults,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useNavigatorState();

  const [activeView, setActiveView] = useState<ActiveMainView>(() =>
    readWelcomeSeenFlag() || state.completedStepIds.length > 0
      ? 'focus'
      : 'objective'
  );
  const [selectedParentPhaseId, setSelectedParentPhaseId] = useState<string>(
    () => activeStep.phase_id
  );
  const [previewedStepId, setPreviewedStepId] = useState<string>(
    () => activeStep.step_id
  );
  const [showAllDoneCelebration, setShowAllDoneCelebration] =
    useState<boolean>(false);
  const [isScenariosOpen, setIsScenariosOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!statusNotice) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStatusNotice(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  useEffect(() => {
    if (!welcomeBackBannerStepTitle) {
      return;
    }
    const timer = window.setTimeout(() => {
      dismissWelcomeBackBanner();
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [welcomeBackBannerStepTitle, dismissWelcomeBackBanner]);

  useEffect(() => {
    setShowAllDoneCelebration(false);
    setPreviewedStepId(activeStep.step_id);
  }, [authUser?.id]);

  const scrollToTop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const displayedFocusStep = useMemo(() => {
    return (
      computedSteps.find((s) => s.step_id === previewedStepId) ?? activeStep
    );
  }, [computedSteps, previewedStepId, activeStep]);

  const displayedParentPhaseProgress = useMemo(() => {
    const targetPhaseId =
      activeView === 'focus'
        ? displayedFocusStep.phase_id
        : selectedParentPhaseId;
    return (
      phasesProgress.find((p) => p.phaseId === targetPhaseId) ??
      phasesProgress[0]!
    );
  }, [
    activeView,
    displayedFocusStep.phase_id,
    selectedParentPhaseId,
    phasesProgress,
  ]);

  const miniStepsForSelectedParent = useMemo(() => {
    return computedSteps.filter(
      (s) => s.phase_id === selectedParentPhaseId
    );
  }, [computedSteps, selectedParentPhaseId]);

  const nextSequentialStep = useMemo(
    () => getNextSequentialMiniStep(displayedFocusStep.step_id, computedSteps),
    [displayedFocusStep.step_id, computedSteps]
  );

  const parallelMomentumStep = useMemo(
    () =>
      findParallelMomentumStep(
        displayedFocusStep.step_id,
        state.completedStepIds,
        waitingStepIds,
        state.householdInputs.applicantMode
      ),
    [
      displayedFocusStep.step_id,
      state.completedStepIds,
      waitingStepIds,
      state.householdInputs.applicantMode,
    ]
  );

  const handleSelectView = useCallback(
    (view: ActiveMainView) => {
      markWelcomeSeenFlag();
      setActiveView(view);
      setShowAllDoneCelebration(false);
      if (view === 'focus') {
        setPreviewedStepId(activeStep.step_id);
      }
      scrollToTop();
    },
    [activeStep.step_id, scrollToTop]
  );

  const handleOpenMiniStep = useCallback(
    (stepId: string) => {
      const target = computedSteps.find((s) => s.step_id === stepId);
      if (!target) {
        return;
      }
      markWelcomeSeenFlag();
      setSelectedParentPhaseId(target.phase_id);
      setPreviewedStepId(target.step_id);
      if (target.status !== 'locked') {
        setActiveStep(target.step_id);
      }
      setShowAllDoneCelebration(false);
      setActiveView('focus');
      scrollToTop();
    },
    [computedSteps, setActiveStep, scrollToTop]
  );

  const handleMarkFocusStepComplete = useCallback(
    (stepId: string) => {
      completeStep(stepId);
      setPreviewedStepId(stepId);
    },
    [completeStep]
  );

  const handleUndoFocusStep = useCallback(
    (stepId: string) => {
      uncompleteStep(stepId);
      setShowAllDoneCelebration(false);
    },
    [uncompleteStep]
  );

  const handleUpdateActiveBorrowerScore = useCallback(
    (nextScore: number) => {
      const mode = state.householdInputs.applicantMode;
      if (mode === 'single_adult_1') {
        updateHouseholdInputs({ adult1MiddleFico: nextScore });
      } else if (mode === 'single_adult_2') {
        updateHouseholdInputs({ adult2MiddleFico: nextScore });
      } else if (
        state.householdInputs.adult1MiddleFico <
        state.householdInputs.adult2MiddleFico
      ) {
        updateHouseholdInputs({ adult1MiddleFico: nextScore });
      } else {
        updateHouseholdInputs({ adult2MiddleFico: nextScore });
      }
    },
    [state.householdInputs, updateHouseholdInputs]
  );

  const handleSwitchApplicantMode = useCallback(
    (mode: ApplicantMode) => {
      updateHouseholdInputs({ applicantMode: mode });
    },
    [updateHouseholdInputs]
  );

  const handleLaunchBoosterFromDrawer = useCallback(() => {
    if (!isCreditBoosterActive) {
      setUnder620ManualToggle(true);
    }
    setIsScenariosOpen(false);
    const ficoStep = computedSteps.find(
      (s) => s.step_id === 'step-check-mortgage-fico' && s.status !== 'locked'
    );
    const pullStep = computedSteps.find(
      (s) => s.step_id === 'step-pull-credit-reports' && s.status !== 'locked'
    );
    const targetId =
      ficoStep?.step_id ?? pullStep?.step_id ?? activeStep.step_id;
    handleOpenMiniStep(targetId);
  }, [
    isCreditBoosterActive,
    setUnder620ManualToggle,
    computedSteps,
    activeStep.step_id,
    handleOpenMiniStep,
  ]);

  const handleFileImportChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    const result = await importProgressJson(file);
    setShowAllDoneCelebration(false);
    setStatusNotice(result.message);
  };

  const handleConfirmReset = () => {
    resetProgress();
    setIsResetModalOpen(false);
    setShowAllDoneCelebration(false);
    setSelectedParentPhaseId(PHASES[0]!.phase_id);
    setPreviewedStepId('step-pull-credit-reports');
    setActiveView('steps-hub');
    setStatusNotice('Progress reset to Step 1.');
    scrollToTop();
  };

  return (
    <div className="hoco-app-shell">
      <Navbar
        activeView={activeView}
        isScenariosOpen={isScenariosOpen}
        isAuthOpen={isAuthOpen}
        overallProgress={overallProgress}
        authUser={authUser}
        syncStatus={syncStatus}
        onSelectView={handleSelectView}
        onOpenScenarios={() => setIsScenariosOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* Quiet Transient Banners (Welcome Back / Import / Reset) */}
      {welcomeBackBannerStepTitle && (
        <div
          role="status"
          style={{
            maxWidth: '720px',
            margin: '0.75rem auto 0',
            padding: '0 1.5rem',
            width: '100%',
          }}
        >
          <div
            className="apple-bento-card"
            style={{
              borderRadius: '18px',
              padding: '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              fontSize: '0.875rem',
              color: '#1D1D1F',
            }}
          >
            <span>
              Welcome back — picking up at{' '}
              <strong>{welcomeBackBannerStepTitle}</strong>.
            </span>
            <button
              type="button"
              onClick={dismissWelcomeBackBanner}
              aria-label="Dismiss welcome banner"
              className="btn-utility-quiet"
              style={{ minHeight: '26px', padding: '0.15rem 0.55rem' }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {statusNotice && (
        <div
          role="status"
          style={{
            maxWidth: '720px',
            margin: '0.75rem auto 0',
            padding: '0 1.5rem',
            width: '100%',
          }}
        >
          <div
            className="apple-bento-card"
            style={{
              borderRadius: '18px',
              padding: '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              fontSize: '0.875rem',
              color: '#1D1D1F',
            }}
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="btn-utility-quiet"
              style={{ minHeight: '26px', padding: '0.15rem 0.55rem' }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          PAGE ROUTING: ONE TASK PER PAGE
         ==================================================================== */}
      {showAllDoneCelebration && overallProgress.percent === 100 ? (
        <main
          aria-label="All 14 steps completed"
          className="hoco-zero-scroll-stage hoco-view-fade"
          style={{ alignItems: 'center', textAlign: 'center' }}
        >
          <div style={{ maxWidth: '580px', margin: '0 auto' }}>
            <h1
              className="apple-step-headline"
              style={{ marginBottom: '1.15rem' }}
            >
              Ready for Howard County’s January 31 enrollment.
            </h1>
            <p
              className="apple-body-muted tabular-nums"
              style={{ margin: '0 auto 2.25rem' }}
            >
              All 14 steps are complete—positioning your household for up to $
              {activeScenario.maxAssistanceUsd.toLocaleString()} in assistance.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => handleSelectView('progress')}
                className="btn-sage-3d"
              >
                View Progress
              </button>
              <button
                type="button"
                onClick={() => handleSelectView('roadmap')}
                className="btn-secondary-clean"
              >
                Roadmap
              </button>
            </div>
          </div>
        </main>
      ) : activeView === 'objective' ? (
        <ObjectivePage
          onGoToSteps={() => {
            markWelcomeSeenFlag();
            setActiveView('steps-hub');
            scrollToTop();
          }}
        />
      ) : activeView === 'progress' ? (
        <>
          <ProgressDeadlinesPage
            overallProgress={overallProgress}
            computedSteps={computedSteps}
            maxAssistanceUsd={activeScenario.maxAssistanceUsd}
            onJumpToMiniStep={handleOpenMiniStep}
          />
          <footer className="hoco-footer">
            <div className="hoco-footer-inner">
              <span>
                {authUser
                  ? `Synced to ${authUser.email || authUser.displayName}`
                  : 'Guest Mode (Local Device)'}
              </span>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileImportChange}
                  className="hoco-sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={exportProgressJson}
                  className="btn-utility-quiet"
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-utility-quiet"
                >
                  Import
                </button>
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(true)}
                  className="btn-utility-quiet"
                >
                  Reset
                </button>
              </div>
            </div>
          </footer>
        </>
      ) : activeView === 'steps-hub' ? (
        <StepsHubPage
          phasesProgress={phasesProgress}
          computedSteps={computedSteps}
          onSelectParentStep={(phaseId) => {
            setSelectedParentPhaseId(phaseId);
            setActiveView('parent-overview');
            scrollToTop();
          }}
        />
      ) : activeView === 'parent-overview' ? (
        <ParentStepOverviewPage
          phaseProgress={displayedParentPhaseProgress}
          totalParentSteps={PHASES.length}
          onLetsStart={() => {
            setActiveView('mini-steps');
            scrollToTop();
          }}
          onBackToHub={() => handleSelectView('steps-hub')}
        />
      ) : activeView === 'mini-steps' ? (
        <MiniStepsListPage
          phaseProgress={displayedParentPhaseProgress}
          totalParentSteps={PHASES.length}
          miniSteps={miniStepsForSelectedParent}
          activeStepId={activeStep.step_id}
          onSelectMiniStep={handleOpenMiniStep}
          onBackToOverview={() => {
            setActiveView('parent-overview');
            scrollToTop();
          }}
        />
      ) : activeView === 'roadmap' ? (
        <main
          className="hoco-view-fade"
          style={{
            width: '100%',
            maxWidth: '1400px',
            margin: '0 auto',
            padding: '1.5rem 1.25rem 3rem',
            backgroundColor: '#FFFFFF',
          }}
        >
          <SwimlaneRoadmap
            steps={computedSteps}
            activeStepId={activeStep.step_id}
            waitingStepIds={waitingStepIds}
            onSelectUnlockedStep={handleOpenMiniStep}
            onOpenLockedStep={handleOpenMiniStep}
          />
        </main>
      ) : (
        <MiniStepFocusPage
          step={displayedFocusStep}
          phaseProgress={displayedParentPhaseProgress}
          totalParentSteps={PHASES.length}
          nextSequentialStep={nextSequentialStep}
          parallelMomentumStep={parallelMomentumStep}
          householdInputs={state.householdInputs}
          evaluatedCreditScore={activeScenario.evaluatedCreditScore}
          isCreditBoosterActive={isCreditBoosterActive}
          checkedBoosterSteps={checkedBoosterSteps}
          waitingStepIds={waitingStepIds}
          checkedMicroSteps={
            state.checkedMicroStepsByStepId[displayedFocusStep.step_id] ?? []
          }
          onToggleMicroStep={(idx) =>
            toggleMicroStep(displayedFocusStep.step_id, idx)
          }
          onToggleUnder620={(enabled) => {
            if (enabled) {
              setUnder620ManualToggle(true);
            } else {
              handleUpdateActiveBorrowerScore(640);
            }
          }}
          onToggleBoosterStep={toggleBoosterStep}
          onSwitchApplicantMode={handleSwitchApplicantMode}
          onSetWaitingOnPartner={setStepWaitingOnPartner}
          onMarkComplete={handleMarkFocusStepComplete}
          onUndoComplete={handleUndoFocusStep}
          onGoToNextStep={handleOpenMiniStep}
          onFinishJourney={() => setShowAllDoneCelebration(true)}
          onBackToMiniSteps={() => {
            setSelectedParentPhaseId(displayedFocusStep.phase_id);
            setActiveView('mini-steps');
            scrollToTop();
          }}
        />
      )}

      {/* Apple-Style What-If Scenario Drawer */}
      <ScenariosDrawer
        isOpen={isScenariosOpen}
        householdInputs={state.householdInputs}
        comparison={scenarioComparison}
        isCreditBoosterActive={isCreditBoosterActive}
        onToggleUnder620={(enabled) => {
          setUnder620ManualToggle(enabled);
        }}
        onLaunchBooster={handleLaunchBoosterFromDrawer}
        onUpdateInputs={updateHouseholdInputs}
        onScaleHouseholdIncome={setScaledHouseholdIncome}
        onResetDefaults={resetHouseholdDefaults}
        onClose={() => setIsScenariosOpen(false)}
      />

      {/* Frosted-Glass Multi-User Sign-In & Cloud Account Sheet */}
      <AuthModal
        isOpen={isAuthOpen}
        isCloudConfigured={isCloudConfigured}
        authUser={authUser}
        syncStatus={syncStatus}
        syncErrorMessage={syncErrorMessage}
        lastSyncedAtIso={lastSyncedAtIso}
        hasLocalGuestWork={hasLocalGuestWork}
        overallProgress={overallProgress}
        onSignInWithGoogle={signInWithGoogle}
        onSendMagicLink={sendEmailMagicLink}
        onSignInWithPassword={signInWithEmailPassword}
        onSignUpWithPassword={signUpWithEmailPassword}
        onSignOut={signOutUser}
        onSyncNow={syncNow}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* Frosted-Glass Reset Confirmation Sheet */}
      {isResetModalOpen && (
        <div
          className="hoco-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsResetModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
            className="hoco-modal-card"
            style={{ maxWidth: '28rem' }}
          >
            <h2
              id="reset-dialog-title"
              style={{
                fontSize: '1.35rem',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: '#1D1D1F',
                margin: '0 0 0.55rem 0',
              }}
            >
              Reset saved progress?
            </h2>
            <p
              style={{
                fontSize: '0.96875rem',
                color: '#6E6E73',
                lineHeight: 1.55,
                margin: '0 0 1.65rem 0',
              }}
            >
              This clears all completed steps and custom sliders
              {authUser ? ' across your synced account' : ' in this browser'}.
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                onClick={() => setIsResetModalOpen(false)}
                className="btn-secondary-clean"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="btn-secondary-clean btn-secondary-active"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
