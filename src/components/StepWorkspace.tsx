import React, { useEffect, useMemo, useState } from 'react';
import { getCoachBlueprintForStep } from '../data/coachGuidance';
import { PHASES } from '../data/roadmapGraph';
import type {
  ApplicantMode,
  ComputedStepNode,
  HouseholdInputs,
  PhaseProgressSummary,
  ProgressSummary,
  ScenarioEvaluationResult,
  Step,
  SwimlaneOwnerRole,
} from '../types/dataContract';
import {
  CREDIT_BOOSTER_STEPS,
  CreditBoosterPlan,
} from './CreditBoosterPlan';
import { FadingChecklist } from './FadingChecklist';

const CREDIT_STEP_IDS: ReadonlySet<string> = new Set([
  'step-pull-credit-reports',
  'step-check-mortgage-fico',
]);

export interface StepWorkspaceProps {
  activeStep: ComputedStepNode;
  computedSteps: ComputedStepNode[];
  overallProgress: ProgressSummary;
  phasesProgress: PhaseProgressSummary[];
  previousStep: Step | null;
  nextRecommendedStep: Step | null;
  activeScenario: ScenarioEvaluationResult;
  householdInputs: HouseholdInputs;
  isCreditBoosterActive: boolean;
  isBoosterFlowOpen: boolean;
  checkedBoosterSteps: number[];
  waitingStepIds: string[];
  checkedMicroSteps: number[];
  checkedDocuments: number[];
  onToggleMicroStep: (index: number) => void;
  onToggleDocument: (index: number) => void;
  onToggleUnder620: (enabled: boolean) => void;
  onOpenBoosterFlow: () => void;
  onCloseBoosterFlow: () => void;
  onToggleBoosterStep: (index: number) => void;
  onUpdateActiveScore: (nextScore: number) => void;
  onSwitchApplicantMode: (mode: ApplicantMode) => void;
  onOpenRescueModal: () => void;
  onSelectUnlockedStep: (stepId: string) => void;
  onOpenLockedStep: (stepId: string) => void;
  onMarkDone: (stepId: string) => void;
  onUndoDone: (stepId: string) => void;
  onBack: () => void;
  onNext: () => void;
  onOpenScenarios: () => void;
  onOpenRoadmap: () => void;
}

function renderOwnerRoleIcon(role: SwimlaneOwnerRole): React.ReactNode {
  switch (role) {
    case 'Homebuyer':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'Housing Counselor':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10L12 5 2 10l10 5 10-5z" />
          <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
        </svg>
      );
    case 'Lender':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10l9-7 9 7" />
          <path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18" />
        </svg>
      );
    case 'Howard County DHCD':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" />
        </svg>
      );
    case 'Maryland MMP / State':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case 'Realtor & Title':
      return (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="8" cy="15" r="4" />
          <path d="M10.85 12.15L19 4M18 5l2 2M15 8l2 2" />
        </svg>
      );
  }
}

export const StepWorkspace: React.FC<StepWorkspaceProps> = ({
  activeStep,
  computedSteps,
  overallProgress,
  phasesProgress,
  previousStep,
  nextRecommendedStep,
  activeScenario,
  householdInputs,
  isCreditBoosterActive,
  isBoosterFlowOpen,
  checkedBoosterSteps,
  waitingStepIds,
  checkedMicroSteps,
  checkedDocuments,
  onToggleMicroStep,
  onToggleDocument,
  onToggleUnder620,
  onOpenBoosterFlow,
  onCloseBoosterFlow,
  onToggleBoosterStep,
  onUpdateActiveScore,
  onSwitchApplicantMode,
  onOpenRescueModal,
  onSelectUnlockedStep,
  onOpenLockedStep,
  onMarkDone,
  onUndoDone,
  onBack,
  onNext,
  onOpenScenarios,
  onOpenRoadmap,
}) => {
  const [isStepsDrawerOpen, setIsStepsDrawerOpen] = useState<boolean>(false);
  const [inspectedPhaseId, setInspectedPhaseId] = useState<string>(activeStep.phase_id);
  const [isDocumentsOpen, setIsDocumentsOpen] = useState<boolean>(false);
  const [criteriaTickedLocally, setCriteriaTickedLocally] = useState<boolean>(false);

  useEffect(() => {
    setInspectedPhaseId(activeStep.phase_id);
    setIsDocumentsOpen(false);
    setCriteriaTickedLocally(activeStep.status === 'completed');
  }, [activeStep.step_id, activeStep.phase_id, activeStep.status]);

  const activePhaseProgress = useMemo(() => {
    return (
      phasesProgress.find((p) => p.phaseId === activeStep.phase_id) ??
      phasesProgress[0]!
    );
  }, [phasesProgress, activeStep.phase_id]);

  const checkedDocsSet = useMemo(() => new Set(checkedDocuments), [checkedDocuments]);

  const stepsGroupedByPhase = useMemo(() => {
    return PHASES.map((phase) => ({
      phase,
      progress: phasesProgress.find((p) => p.phaseId === phase.phase_id),
      steps: computedSteps.filter((s) => s.phase_id === phase.phase_id),
    }));
  }, [computedSteps, phasesProgress]);

  const handlePhaseTabClick = (phaseId: string) => {
    setInspectedPhaseId(phaseId);
    const phaseSteps = computedSteps.filter((s) => s.phase_id === phaseId);
    const firstActionable =
      phaseSteps.find((s) => s.status === 'unlocked') ??
      phaseSteps.find((s) => s.status === 'completed');

    if (isStepsDrawerOpen) {
      return;
    }

    if (firstActionable && phaseId !== activeStep.phase_id) {
      onSelectUnlockedStep(firstActionable.step_id);
    } else {
      setIsStepsDrawerOpen(true);
    }
  };

  const isStepCompleted = activeStep.status === 'completed';
  const isCreditStep = CREDIT_STEP_IDS.has(activeStep.step_id);
  const waitingSet = useMemo(() => new Set(waitingStepIds), [waitingStepIds]);
  const isActiveWaitingOnPartner =
    !isStepCompleted && waitingSet.has(activeStep.step_id);
  const coachBlueprint = useMemo(
    () => getCoachBlueprintForStep(activeStep.step_id),
    [activeStep.step_id]
  );

  // Endowed Progress & Value-At-Stake framing (keeps $40,000+ HoCo SDLP goal visible even while <620 Credit Booster is rebuilding)
  const endowedDisplayPercent =
    overallProgress.completed > 0 ? overallProgress.percent : 10;
  const endowedProgressLabel =
    overallProgress.completed > 0
      ? `${overallProgress.percent}% Complete`
      : `${endowedDisplayPercent}% Head-Start Active`;
  const assistanceValueAtStakeUsd =
    activeScenario.maxAssistanceUsd > 0
      ? activeScenario.maxAssistanceUsd
      : 40000;

  return (
    <main className="hoco-workspace-container hoco-view-fade">
      {/* Endowed Progress & Value-At-Stake Motivation Pill */}
      <div
        style={{
          marginBottom: '1.4rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem',
        }}
      >
        <span
          className="tabular-nums"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            borderRadius: '9999px',
            padding: '0.38rem 0.95rem',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: '#1D1D1F',
            backgroundColor: '#F5F5F7',
            border: '1px solid rgba(0, 0, 0, 0.05)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '9999px',
              backgroundColor: '#66BB6A',
            }}
          />
          <span>
            {endowedProgressLabel} · ~$
            {assistanceValueAtStakeUsd.toLocaleString()}+ Assistance Path Active
          </span>
        </span>
      </div>

      {/* 1. Calm Phase Progress Strip & Pill Switcher */}
      <section
        aria-label="Phase progress and step switcher"
        style={{
          marginBottom: '2.75rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.6rem',
          }}
        >
          <span
            className="tabular-nums"
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#6E6E73',
            }}
          >
            Phase {activePhaseProgress.order} of {phasesProgress.length} ·{' '}
            {activePhaseProgress.title}
          </span>
          <span
            className="tabular-nums"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: '#1D1D1F',
            }}
          >
            {activePhaseProgress.completed} of {activePhaseProgress.total} (
            {activePhaseProgress.percent}%)
          </span>
        </div>

        {/* Thin Apple Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={activePhaseProgress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${activePhaseProgress.title} completion: ${activePhaseProgress.percent}%`}
          style={{
            height: '5px',
            width: '100%',
            backgroundColor: '#F5F5F7',
            borderRadius: '9999px',
            overflow: 'hidden',
            marginBottom: '1.15rem',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${activePhaseProgress.percent}%`,
              background: 'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)',
              borderRadius: '9999px',
              transition: 'width 420ms cubic-bezier(0.25, 1, 0.5, 1)',
            }}
          />
        </div>

        {/* Phase Pills + Steps Drawer Trigger */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.55rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            {phasesProgress.map((phaseItem) => {
              const isCurrentPhase = isStepsDrawerOpen
                ? inspectedPhaseId === phaseItem.phaseId
                : activeStep.phase_id === phaseItem.phaseId;
              const isPhaseDone = phaseItem.percent === 100;

              return (
                <button
                  key={phaseItem.phaseId}
                  type="button"
                  onClick={() => handlePhaseTabClick(phaseItem.phaseId)}
                  aria-label={`Phase ${phaseItem.order}: ${phaseItem.title} (${phaseItem.completed} of ${phaseItem.total} completed)`}
                  className={`btn-secondary-clean ${
                    isCurrentPhase ? 'btn-secondary-active' : ''
                  }`}
                  style={{
                    minHeight: '38px',
                    padding: '0.45rem 0.95rem',
                    fontSize: '0.875rem',
                  }}
                >
                  {isPhaseDone && (
                    <svg
                      aria-hidden="true"
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={isCurrentPhase ? '#A5D6A7' : '#1B4332'}
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  )}
                  <span>{phaseItem.buttonLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsStepsDrawerOpen((open) => !open)}
            aria-expanded={isStepsDrawerOpen}
            aria-label={`Toggle all ${computedSteps.length} checklist steps`}
            className={`btn-secondary-clean ${
              isStepsDrawerOpen ? 'btn-secondary-active' : ''
            }`}
            style={{
              minHeight: '38px',
              padding: '0.45rem 1rem',
              fontSize: '0.875rem',
            }}
          >
            <span>Steps</span>
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: isStepsDrawerOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 240ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* Collapsible Bento All-Phases Checklist Switcher (Zero Dead Locked Steps) */}
        {isStepsDrawerOpen && (
          <div
            className="apple-bento-card"
            style={{
              marginTop: '1.15rem',
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.35rem',
            }}
          >
            {stepsGroupedByPhase.map(({ phase, progress, steps }) => {
              const isSelectedGroup = phase.phase_id === inspectedPhaseId;
              return (
                <div key={phase.phase_id}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '0.6rem',
                      padding: '0 0.35rem',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.055em',
                        color: isSelectedGroup ? '#1D1D1F' : '#6E6E73',
                      }}
                    >
                      Phase {phase.order} · {phase.title}
                    </span>
                    {progress && (
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          color: '#6E6E73',
                        }}
                      >
                        {progress.completed}/{progress.total}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem',
                    }}
                  >
                    {steps.map((node) => {
                      const isActive = node.step_id === activeStep.step_id;
                      const isLocked = node.status === 'locked';
                      const isDone = node.status === 'completed';

                      const handleRowActivate = () => {
                        if (isLocked) {
                          onOpenLockedStep(node.step_id);
                        } else {
                          onSelectUnlockedStep(node.step_id);
                          setIsStepsDrawerOpen(false);
                        }
                      };

                      return (
                        <div
                          key={node.step_id}
                          onClick={handleRowActivate}
                          className="apple-inner-white-card"
                          style={{
                            padding: '0.95rem 1.15rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '1rem',
                            cursor: 'pointer',
                            border: isActive
                              ? '1.5px solid #1D1D1F'
                              : isDone
                              ? '1px solid rgba(102, 187, 106, 0.32)'
                              : '1px solid rgba(0, 0, 0, 0.04)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.8rem',
                              minWidth: 0,
                              flex: 1,
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                marginTop: '0.2rem',
                                flexShrink: 0,
                                color: isDone
                                  ? '#1B4332'
                                  : isLocked
                                  ? '#6E6E73'
                                  : '#1D1D1F',
                              }}
                            >
                              {isDone ? (
                                <svg
                                  width="18"
                                  height="18"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.85"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M20 6L9 17l-5-5" />
                                </svg>
                              ) : isLocked ? (
                                <svg
                                  width="17"
                                  height="17"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.7"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <rect x="4" y="11" width="16" height="10" rx="2.5" />
                                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                </svg>
                              ) : (
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                >
                                  <circle cx="12" cy="12" r="4.5" />
                                </svg>
                              )}
                            </span>

                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                  gap: '0.45rem',
                                  fontSize: '1.05rem',
                                  fontWeight: isActive ? 600 : 500,
                                  lineHeight: 1.38,
                                  letterSpacing: '-0.01em',
                                  color: isLocked ? '#6E6E73' : '#1D1D1F',
                                }}
                              >
                                <span>{node.title}</span>
                                {isCreditBoosterActive &&
                                  CREDIT_STEP_IDS.has(node.step_id) && (
                                    <span
                                      style={{
                                        fontSize: '0.725rem',
                                        fontWeight: 600,
                                        padding: '0.14rem 0.55rem',
                                        borderRadius: '9999px',
                                        backgroundColor:
                                          'rgba(165, 214, 167, 0.28)',
                                        color: '#1B4332',
                                        border:
                                          '1px solid rgba(102, 187, 106, 0.34)',
                                      }}
                                    >
                                      Credit Booster Active
                                    </span>
                                  )}
                                {!isDone && waitingSet.has(node.step_id) && (
                                  <span
                                    style={{
                                      fontSize: '0.725rem',
                                      fontWeight: 600,
                                      padding: '0.14rem 0.55rem',
                                      borderRadius: '9999px',
                                      backgroundColor: '#F5F5F7',
                                      color: '#1D1D1F',
                                      border: '1px solid rgba(0, 0, 0, 0.08)',
                                    }}
                                  >
                                    Waiting on External Partner
                                  </span>
                                )}
                              </div>
                              <div
                                className="tabular-nums"
                                style={{
                                  fontSize: '0.8125rem',
                                  color: '#6E6E73',
                                  marginTop: '0.2rem',
                                }}
                              >
                                {node.targetBadgeLabel}
                                {isLocked && node.unmetPrerequisites.length > 0
                                  ? ` · ${node.unmetPrerequisites.length} prerequisite${
                                      node.unmetPrerequisites.length === 1 ? '' : 's'
                                    }`
                                  : ''}
                              </div>
                            </div>
                          </div>

                          {isLocked ? (
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              aria-label={`Locked step: ${node.title}. ${node.targetBadgeLabel}. Activate to view unlock prerequisites.`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenLockedStep(node.step_id);
                              }}
                              className="btn-locked-trigger"
                              style={{ flexShrink: 0 }}
                            >
                              <svg
                                aria-hidden="true"
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                              </svg>
                              <span>Unlock</span>
                            </button>
                          ) : isDone ? (
                            <button
                              type="button"
                              aria-label={`Completed step: ${node.title}. Activate to review step.`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectUnlockedStep(node.step_id);
                                setIsStepsDrawerOpen(false);
                              }}
                              className="btn-done-pill"
                              style={{ flexShrink: 0 }}
                            >
                              <svg
                                aria-hidden="true"
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M20 6L9 17l-5-5" />
                              </svg>
                              <span>Done</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Unlocked step: ${node.title}. ${node.targetBadgeLabel}. Activate to ${node.one_word_action.toLowerCase()}.`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectUnlockedStep(node.step_id);
                                setIsStepsDrawerOpen(false);
                              }}
                              className="btn-secondary-clean"
                              style={{
                                flexShrink: 0,
                                minHeight: '38px',
                                padding: '0.45rem 0.95rem',
                                fontSize: '0.875rem',
                              }}
                            >
                              {node.one_word_action}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Focused Single-Step Workspace (Neutral Apple Soft-Gray Metadata + Large Graphite Headline) */}
      <article aria-labelledby="active-step-headline">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1.25rem',
          }}
        >
          {/* Pill 1: Neutral Apple Soft-Gray Owner Role */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              borderRadius: '9999px',
              padding: '0.32rem 0.85rem',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: '#1D1D1F',
              backgroundColor: '#F5F5F7',
              border: '1px solid rgba(0, 0, 0, 0.04)',
            }}
          >
            {renderOwnerRoleIcon(activeStep.lane.owner_role)}
            <span>{activeStep.lane.owner_role}</span>
          </span>

          {/* Pill 2: Reverse-Engineered Jan 31 Target Due Date */}
          <span
            className="tabular-nums"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.38rem',
              borderRadius: '9999px',
              padding: '0.32rem 0.85rem',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: '#6E6E73',
              backgroundColor: '#F5F5F7',
              border: '1px solid rgba(0, 0, 0, 0.04)',
            }}
          >
            <svg
              aria-hidden="true"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>{activeStep.targetBadgeLabel}</span>
          </span>

          {/* Pill 3: Calm Status Indicator */}
          {isStepCompleted ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.32rem',
                borderRadius: '9999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#1B4332',
                backgroundColor: 'rgba(165, 214, 167, 0.24)',
                border: '1px solid rgba(102, 187, 106, 0.32)',
              }}
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.85"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
              <span>Completed</span>
            </span>
          ) : activeStep.isCriticalPath ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.32rem',
                borderRadius: '9999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 500,
                color: '#1D1D1F',
                backgroundColor: '#F5F5F7',
                border: '1px solid rgba(0, 0, 0, 0.06)',
              }}
            >
              <span>Critical Path</span>
            </span>
          ) : activeStep.is_parallelizable ? (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.32rem',
                borderRadius: '9999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 500,
                color: '#6E6E73',
                backgroundColor: '#F5F5F7',
                border: '1px solid rgba(0, 0, 0, 0.04)',
              }}
            >
              <span>Parallel</span>
            </span>
          ) : null}

          {/* Subtle Credit Booster Active Pill Badge on Credit Steps */}
          {isCreditStep && isCreditBoosterActive && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.38rem',
                borderRadius: '9999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#1B4332',
                backgroundColor: 'rgba(165, 214, 167, 0.28)',
                border: '1px solid rgba(102, 187, 106, 0.36)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '6.5px',
                  height: '6.5px',
                  borderRadius: '9999px',
                  backgroundColor: '#66BB6A',
                }}
              />
              <span>Credit Booster Active</span>
            </span>
          )}
          {isActiveWaitingOnPartner && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.38rem',
                borderRadius: '9999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#1D1D1F',
                backgroundColor: '#F5F5F7',
                border: '1px solid rgba(0, 0, 0, 0.08)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '6.5px',
                  height: '6.5px',
                  borderRadius: '9999px',
                  backgroundColor: '#66BB6A',
                }}
              />
              <span>Waiting on External Partner</span>
            </span>
          )}
        </div>

        {/* Apple Display Step Headline (36px–48px, 600 weight, -0.025em tracking) */}
        <h1 id="active-step-headline" className="apple-step-headline">
          {activeStep.title}
        </h1>

        {/* Implementation-Intention ("Trap to avoid" / "If-Then") Callout Box */}
        {coachBlueprint.calloutText && (
          <div
            className="apple-bento-card"
            style={{
              marginTop: '1.35rem',
              padding: '1.05rem 1.3rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
            }}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1B4332"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ flexShrink: 0, marginTop: '0.18rem' }}
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v4.5" />
              <circle cx="12" cy="16.2" r="0.6" fill="#1B4332" />
            </svg>
            <div
              style={{
                fontSize: '0.9375rem',
                lineHeight: 1.52,
                color: '#6E6E73',
              }}
            >
              <strong style={{ color: '#1D1D1F', fontWeight: 600 }}>
                {coachBlueprint.calloutBadge ?? 'Trap to avoid'}:{' '}
              </strong>
              {coachBlueprint.calloutText}
            </div>
          </div>
        )}

        {/* Credit Step "< 620 Credit Score Booster" Toggle & Interactive Guided Flow */}
        {isCreditStep && (
          <div style={{ marginTop: '1.5rem' }}>
            <div
              className="apple-bento-card"
              style={{
                padding: '1.15rem 1.35rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.9rem',
              }}
            >
              <label
                htmlFor={`under-620-toggle-${activeStep.step_id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  cursor: 'pointer',
                  flex: 1,
                  minWidth: '220px',
                }}
              >
                <input
                  id={`under-620-toggle-${activeStep.step_id}`}
                  type="checkbox"
                  checked={isCreditBoosterActive}
                  onChange={(e) => onToggleUnder620(e.target.checked)}
                  className="hoco-checkbox"
                  style={{ marginTop: 0 }}
                />
                <div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: '#1D1D1F',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    My credit score is under 620
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: '0.84375rem',
                      color: '#6E6E73',
                      marginTop: '0.15rem',
                    }}
                  >
                    Effective middle FICO: {activeScenario.evaluatedCreditScore}
                    {checkedBoosterSteps.length > 0
                      ? ` · ${checkedBoosterSteps.length}/${CREDIT_BOOSTER_STEPS.length} booster steps checked`
                      : ' · Unlock 5-to-30 day FICO 2/4/5 boost plan'}
                  </div>
                </div>
              </label>

              {!isBoosterFlowOpen && (
                <button
                  type="button"
                  onClick={onOpenBoosterFlow}
                  className="btn-sage-3d"
                  style={{
                    minHeight: '44px',
                    padding: '0.65rem 1.35rem',
                    fontSize: '0.95rem',
                  }}
                >
                  Boost
                </button>
              )}
            </div>

            {isBoosterFlowOpen && (
              <CreditBoosterPlan
                evaluatedCreditScore={activeScenario.evaluatedCreditScore}
                householdInputs={householdInputs}
                checkedBoosterSteps={checkedBoosterSteps}
                onToggleBoosterStep={onToggleBoosterStep}
                onUpdateActiveScore={onUpdateActiveScore}
                onSwitchToSingleSpouse={onSwitchApplicantMode}
                onOpenWhatIf={onOpenScenarios}
                onDone={onCloseBoosterFlow}
              />
            )}
          </div>
        )}

        {/* 3. Soft Fading Checklist & Description */}
        <FadingChecklist
          step={activeStep}
          checkedMicroSteps={checkedMicroSteps}
          onToggleMicroStep={onToggleMicroStep}
        />

        {/* Scenario Mode Quick-Compare Bento Card on `step-select-applicant-mode` */}
        {activeStep.step_id === 'step-select-applicant-mode' && (
          <div
            className="apple-bento-card"
            style={{
              marginBottom: '1.5rem',
              padding: '1.35rem 1.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div style={{ flex: 1, minWidth: '220px' }}>
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Active Household Scenario
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 600,
                  color: '#1D1D1F',
                  marginTop: '0.25rem',
                  letterSpacing: '-0.01em',
                }}
              >
                {activeScenario.modeLabel} · $
                {activeScenario.estimatedMaxBuyingPowerUsd.toLocaleString()} Max Power
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '0.9375rem',
                  color: '#6E6E73',
                  marginTop: '0.2rem',
                }}
              >
                ${activeScenario.minAssistanceUsd.toLocaleString()}–$
                {activeScenario.maxAssistanceUsd.toLocaleString()} stackable assistance ·{' '}
                {activeScenario.evaluatedCreditScore} effective FICO
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenScenarios}
              className="btn-secondary-clean"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              Scenarios
            </button>
          </div>
        )}

        {/* 4. Collapsible Required Documents Bento Section */}
        <section aria-label="Required documents" style={{ marginBottom: '1.5rem' }}>
          {activeStep.required_documents.length === 0 ? (
            <div
              className="apple-bento-card"
              style={{
                padding: '1.15rem 1.5rem',
                fontSize: '0.9375rem',
                color: '#6E6E73',
              }}
            >
              Required paperwork — None needed for this step
            </div>
          ) : (
            <div
              className="apple-bento-card"
              style={{
                padding: '1.15rem 1.35rem',
              }}
            >
              <div
                onClick={() => setIsDocumentsOpen((open) => !open)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  cursor: 'pointer',
                  padding: '0.15rem 0.15rem',
                }}
              >
                <div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      letterSpacing: '-0.01em',
                      color: '#1D1D1F',
                    }}
                  >
                    Required paperwork ({checkedDocsSet.size} of{' '}
                    {activeStep.required_documents.length} ready)
                  </div>
                  <div
                    style={{
                      fontSize: '0.875rem',
                      color: '#6E6E73',
                      marginTop: '0.15rem',
                    }}
                  >
                    Official forms, cost ($0), and download instructions
                  </div>
                </div>

                <button
                  type="button"
                  aria-expanded={isDocumentsOpen}
                  aria-label={`Toggle ${activeStep.required_documents.length} required documents`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDocumentsOpen((open) => !open);
                  }}
                  className="btn-secondary-clean"
                  style={{
                    flexShrink: 0,
                    backgroundColor: '#FFFFFF',
                    minHeight: '40px',
                    padding: '0.45rem 1rem',
                    fontSize: '0.875rem',
                  }}
                >
                  <span>Documents</span>
                  <svg
                    aria-hidden="true"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: isDocumentsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 240ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>

              {isDocumentsOpen && (
                <div
                  style={{
                    marginTop: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  {activeStep.required_documents.map((doc, idx) => {
                    const isDocChecked = checkedDocsSet.has(idx);
                    const docId = `doc-${activeStep.step_id}-${idx}`;
                    const isFree =
                      doc.cost_usd === null ||
                      doc.cost_usd === undefined ||
                      doc.cost_usd === 0;

                    return (
                      <div
                        key={docId}
                        className="apple-inner-white-card"
                        style={{
                          padding: '1.1rem 1.25rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '0.9rem',
                          }}
                        >
                          <input
                            id={docId}
                            type="checkbox"
                            checked={isDocChecked}
                            onChange={() => onToggleDocument(idx)}
                            className="hoco-checkbox"
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                              }}
                            >
                              <label
                                htmlFor={docId}
                                style={{
                                  fontSize: '1.05rem',
                                  fontWeight: 600,
                                  letterSpacing: '-0.01em',
                                  cursor: 'pointer',
                                  color: isDocChecked ? '#6E6E73' : '#1D1D1F',
                                  textDecoration: isDocChecked ? 'line-through' : 'none',
                                }}
                              >
                                {doc.document_name}
                              </label>

                              <span
                                className="tabular-nums"
                                style={{
                                  borderRadius: '9999px',
                                  padding: '0.18rem 0.7rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 500,
                                  backgroundColor: '#F5F5F7',
                                  color: '#6E6E73',
                                }}
                              >
                                {isFree ? '$0 · Free' : `$${doc.cost_usd}`}
                              </span>
                            </div>

                            <p
                              style={{
                                fontSize: '0.9375rem',
                                color: '#6E6E73',
                                lineHeight: 1.5,
                                margin: '0.35rem 0 0 0',
                              }}
                            >
                              {doc.how_to_get_it}
                            </p>

                            {doc.official_url && (
                              <div style={{ marginTop: '0.6rem' }}>
                                <a
                                  href={doc.official_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 500,
                                    color: '#1D1D1F',
                                    textDecoration: 'none',
                                  }}
                                >
                                  <span>Official Portal</span>
                                  <svg
                                    aria-hidden="true"
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    <path d="M7 17L17 7" />
                                    <path d="M7 7h10v10" />
                                  </svg>
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 5. Completion Goal Bento Card */}
        <label
          htmlFor={`criteria-${activeStep.step_id}`}
          className="apple-bento-card"
          style={{
            marginBottom: '2.5rem',
            padding: '1.35rem 1.5rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.95rem',
            cursor: 'pointer',
            border: isStepCompleted
              ? '1px solid rgba(102, 187, 106, 0.4)'
              : '1px solid rgba(0, 0, 0, 0.04)',
          }}
        >
          <input
            id={`criteria-${activeStep.step_id}`}
            type="checkbox"
            checked={isStepCompleted || criteriaTickedLocally}
            onChange={(e) => {
              if (isStepCompleted) {
                onUndoDone(activeStep.step_id);
                setCriteriaTickedLocally(false);
              } else {
                setCriteriaTickedLocally(e.target.checked);
              }
            }}
            className="hoco-checkbox"
          />
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: isStepCompleted ? '#1B4332' : '#6E6E73',
                marginBottom: '0.3rem',
              }}
            >
              {isStepCompleted ? 'Step Completed' : 'Completion Goal'}
            </div>
            <div
              style={{
                fontSize: 'clamp(18px, 1.85vw, 20px)',
                fontWeight: 500,
                color: '#1D1D1F',
                lineHeight: 1.5,
                letterSpacing: '-0.01em',
              }}
            >
              {activeStep.completion_criteria}
            </div>
          </div>
        </label>

        {/* 6. Bottom Navigation Bar (Sole Primary Color Accent: 3D Soft Light-Green CTA) */}
        <div
          style={{
            paddingTop: '1.5rem',
            borderTop: '1px solid rgba(0, 0, 0, 0.06)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          <div>
            {previousStep ? (
              <button
                type="button"
                onClick={onBack}
                className="btn-secondary-clean"
                aria-label={`Back to ${previousStep.title}`}
              >
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H5" />
                  <path d="M11 18l-6-6 6-6" />
                </svg>
                <span>Back</span>
              </button>
            ) : null}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            {isStepCompleted ? (
              <>
                <button
                  type="button"
                  onClick={() => onUndoDone(activeStep.step_id)}
                  className="btn-secondary-clean"
                  aria-label={`Undo completion for ${activeStep.title}`}
                >
                  Undo
                </button>

                {nextRecommendedStep ? (
                  <button
                    type="button"
                    onClick={onNext}
                    className="btn-sage-3d"
                    aria-label={`Next step: ${nextRecommendedStep.title}`}
                  >
                    <span>Next</span>
                    <svg
                      aria-hidden="true"
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14" />
                      <path d="M13 6l6 6-6 6" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenRoadmap}
                    className="btn-sage-3d"
                  >
                    Roadmap
                  </button>
                )}
              </>
            ) : (
              <>
                {nextRecommendedStep && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="btn-secondary-clean"
                    aria-label={`Skip ahead to unlocked step: ${nextRecommendedStep.title}`}
                  >
                    Next
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onMarkDone(activeStep.step_id)}
                  className="btn-sage-3d"
                  aria-label={`Mark ${activeStep.title} done`}
                >
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  <span>Done</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Persistent "I'm Stuck" Service-Provider Coach Rescue Trigger Below Primary CTA */}
        <div
          style={{
            marginTop: '1.15rem',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <button
            type="button"
            onClick={onOpenRescueModal}
            aria-haspopup="dialog"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#F5F5F7',
              border: '1px solid rgba(0, 0, 0, 0.04)',
              borderRadius: '9999px',
              padding: '0.52rem 1.15rem',
              minHeight: '38px',
              fontSize: '0.875rem',
              fontWeight: 500,
              letterSpacing: '-0.008em',
              color: '#6E6E73',
              cursor: 'pointer',
              transition:
                'background-color 200ms cubic-bezier(0.25, 1, 0.5, 1), color 200ms cubic-bezier(0.25, 1, 0.5, 1)',
            }}
          >
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.1-2.5 3.6" />
              <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
            </svg>
            <span>Need help? Resolve a roadblock</span>
          </button>
        </div>
      </article>
    </main>
  );
};
