import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  VERIFIED_PORTAL_DIRECTORY,
  getCoachBlueprintForStep,
} from '../data/coachGuidance';
import {
  getMiniStepCode,
  getMiniStepCopy,
  getParentStepCopy,
} from '../data/uxCopy';
import type {
  ApplicantMode,
  ComputedStepNode,
  HouseholdInputs,
  PhaseProgressSummary,
  Step,
} from '../types/dataContract';
import { CREDIT_BOOSTER_STEPS } from './CreditBoosterPlan';

export type CenterStageMode = 'process' | 'traps' | 'help' | 'booster';
type HelpSubPath = null | 'paperwork' | 'waiting' | 'microstep';

const CREDIT_STEP_IDS: ReadonlySet<string> = new Set([
  'step-pull-credit-reports',
  'step-check-mortgage-fico',
]);

const FIVE_MINUTES_SECONDS = 300;

export interface MiniStepFocusPageProps {
  step: ComputedStepNode;
  phaseProgress: PhaseProgressSummary;
  totalParentSteps: number;
  nextSequentialStep: ComputedStepNode | null;
  parallelMomentumStep: Step | null;
  householdInputs: HouseholdInputs;
  evaluatedCreditScore: number;
  isCreditBoosterActive: boolean;
  checkedBoosterSteps: number[];
  waitingStepIds: string[];
  checkedMicroSteps: number[];
  onToggleMicroStep: (index: number) => void;
  onToggleUnder620: (enabled: boolean) => void;
  onToggleBoosterStep: (index: number) => void;
  onSwitchApplicantMode: (mode: ApplicantMode) => void;
  onSetWaitingOnPartner: (stepId: string, waiting: boolean) => void;
  onMarkComplete: (stepId: string) => void;
  onUndoComplete: (stepId: string) => void;
  onGoToNextStep: (nextStepId: string) => void;
  onFinishJourney: () => void;
  onBackToMiniSteps: () => void;
}

export const MiniStepFocusPage: React.FC<MiniStepFocusPageProps> = ({
  step,
  phaseProgress,
  totalParentSteps,
  nextSequentialStep,
  parallelMomentumStep,
  householdInputs,
  evaluatedCreditScore,
  isCreditBoosterActive,
  checkedBoosterSteps,
  waitingStepIds,
  checkedMicroSteps,
  onToggleMicroStep,
  onToggleUnder620,
  onToggleBoosterStep,
  onSwitchApplicantMode,
  onSetWaitingOnPartner,
  onMarkComplete,
  onUndoComplete,
  onGoToNextStep,
  onFinishJourney,
  onBackToMiniSteps,
}) => {
  const [renderedMode, setRenderedMode] = useState<CenterStageMode>('process');
  const [isSwapping, setIsSwapping] = useState<boolean>(false);
  const [helpSubPath, setHelpSubPath] = useState<HelpSubPath>(null);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(FIVE_MINUTES_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  const swapTimerRef = useRef<number | null>(null);

  const parentCopy = getParentStepCopy(phaseProgress.phaseId);
  const miniCopy = getMiniStepCopy(step.step_id);
  const coachBlueprint = useMemo(
    () => getCoachBlueprintForStep(step.step_id),
    [step.step_id]
  );

  const isCreditStep = CREDIT_STEP_IDS.has(step.step_id);
  const isCompleted = step.status === 'completed';
  const isLocked = step.status === 'locked';
  const isWaitingOnPartner = waitingStepIds.includes(step.step_id);

  // Reset Center Stage cleanly whenever the active mini-step changes
  useEffect(() => {
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    setRenderedMode('process');
    setIsSwapping(false);
    setHelpSubPath(null);
    setCopiedScript(false);
    setIsTimerRunning(false);
    setTimerSeconds(FIVE_MINUTES_SECONDS);
  }, [step.step_id]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  // 5-Minute Tiny-Habit Timer inside Center Stage Help view
  useEffect(() => {
    if (
      renderedMode !== 'help' ||
      helpSubPath !== 'microstep' ||
      !isTimerRunning
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [renderedMode, helpSubPath, isTimerRunning]);

  useEffect(() => {
    if (isTimerRunning && timerSeconds === 0) {
      setIsTimerRunning(false);
    }
  }, [isTimerRunning, timerSeconds]);

  const swapCenterStage = useCallback(
    (targetMode: CenterStageMode) => {
      if (targetMode === renderedMode && !isSwapping) {
        return;
      }
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
      setIsSwapping(true);
      swapTimerRef.current = window.setTimeout(() => {
        setRenderedMode(targetMode);
        if (targetMode !== 'help') {
          setHelpSubPath(null);
          setIsTimerRunning(false);
        }
        window.requestAnimationFrame(() => {
          setIsSwapping(false);
        });
        swapTimerRef.current = null;
      }, 150);
    },
    [renderedMode, isSwapping]
  );

  const firstPrereq =
    step.earliestReadyPrerequisite ?? step.unmetPrerequisites[0] ?? null;
  const firstPrereqCode = firstPrereq
    ? getMiniStepCode(firstPrereq.step_id)
    : '1.1';

  const nextStepCode = nextSequentialStep
    ? getMiniStepCode(nextSequentialStep.step_id)
    : null;

  const orderedPortals = useMemo(() => {
    const primarySet = new Set(coachBlueprint.primaryPortalIds);
    return VERIFIED_PORTAL_DIRECTORY.filter((p) => primarySet.has(p.id));
  }, [coachBlueprint.primaryPortalIds]);

  const checkedMicroSet = useMemo(
    () => new Set(checkedMicroSteps),
    [checkedMicroSteps]
  );
  const checkedBoosterSet = useMemo(
    () => new Set(checkedBoosterSteps),
    [checkedBoosterSteps]
  );

  const spouseShieldCandidate = useMemo(() => {
    const a1 = householdInputs.adult1MiddleFico;
    const a2 = householdInputs.adult2MiddleFico;
    if (a1 >= 640 && a2 < 620 && householdInputs.adult1IncomeUsd > 0) {
      return {
        label: `Switch to Single (Adult 1: ${a1} FICO)`,
        mode: 'single_adult_1' as ApplicantMode,
      };
    }
    if (a2 >= 640 && a1 < 620 && householdInputs.adult2IncomeUsd > 0) {
      return {
        label: `Switch to Single (Adult 2: ${a2} FICO)`,
        mode: 'single_adult_2' as ApplicantMode,
      };
    }
    return null;
  }, [householdInputs]);

  const handleCopyScript = async () => {
    const text = `Subject: ${coachBlueprint.followUpSubject}\n\n${coachBlueprint.followUpScript}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback handled silently
    }
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 2400);
  };

  const mins = Math.floor(timerSeconds / 60);
  const secs = timerSeconds % 60;
  const formattedTimer = `${mins < 10 ? `0${mins}` : mins}:${
    secs < 10 ? `0${secs}` : secs
  }`;

  return (
    <main
      aria-labelledby="focus-step-heading"
      className="hoco-zero-scroll-stage hoco-view-fade"
    >
      {/* 1. COMPACT PROGRESS ROW */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <button
              type="button"
              onClick={onBackToMiniSteps}
              className="btn-utility-quiet"
            >
              ← Step {parentCopy.stepNumber}
            </button>
            <span
              className="tabular-nums"
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#6E6E73',
              }}
            >
              Step {parentCopy.stepNumber} of {totalParentSteps} ·{' '}
              {parentCopy.shortTitle}
            </span>
          </div>

          <span
            className="tabular-nums"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: '#1D1D1F',
            }}
          >
            {phaseProgress.completed} of {phaseProgress.total} (
            {phaseProgress.percent}%)
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={phaseProgress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Step ${parentCopy.stepNumber} progress: ${phaseProgress.percent}%`}
          style={{
            height: '5px',
            width: '100%',
            backgroundColor: '#F5F5F7',
            borderRadius: '9999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${phaseProgress.percent}%`,
              background: 'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)',
              borderRadius: '9999px',
              transition: 'width 400ms cubic-bezier(0.25, 1, 0.5, 1)',
            }}
          />
        </div>
      </div>

      {/* 2. CONCISE 1-LINE APPLE DISPLAY HEADING */}
      <h1
        id="focus-step-heading"
        className="apple-step-headline"
        style={{
          fontSize: 'clamp(28px, 3.6vw, 39px)',
          lineHeight: 1.15,
          textAlign: 'center',
          marginBottom: '1.5rem',
        }}
      >
        <span
          className="tabular-nums"
          style={{ color: '#6E6E73', marginRight: '0.45rem', fontWeight: 500 }}
        >
          {miniCopy.code}
        </span>
        {miniCopy.shortTitle}
      </h1>

      {/* 3. CENTER STAGE CARD (ROW 7 — IN-PLACE FADE SWAP CONTAINER) */}
      <section
        aria-label="Step details stage"
        data-stage-mode={renderedMode}
        className={`center-stage-card focus-center-stage ${
          isSwapping ? 'center-stage-swapping' : 'center-stage-visible'
        }`}
        style={{
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: renderedMode === 'process' ? 'center' : 'flex-start',
          overflowY: renderedMode === 'process' ? 'hidden' : 'auto',
        }}
      >
        {/* Top Back-to-Step Bar when in any secondary disclosure mode */}
        {renderedMode !== 'process' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              marginBottom: '0.95rem',
              paddingBottom: '0.65rem',
              borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => swapCenterStage('process')}
              className="btn-utility-quiet"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#1D1D1F',
                fontWeight: 600,
              }}
            >
              ← Back to Step
            </button>

            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#6E6E73',
              }}
            >
              {renderedMode === 'traps'
                ? 'Traps & Pro Tips'
                : renderedMode === 'help'
                ? 'Need Help?'
                : 'Credit < 620 Booster'}
            </span>
          </div>
        )}

        {/* MODE A: DEFAULT PROCESS EXPLANATION */}
        {renderedMode === 'process' && (
          <div style={{ textAlign: 'center', maxWidth: '37rem', margin: '0 auto' }}>
            <p
              style={{
                fontSize: 'clamp(19.5px, 2.2vw, 22.5px)',
                fontWeight: 400,
                lineHeight: 1.55,
                letterSpacing: '-0.012em',
                color: '#1D1D1F',
                margin: 0,
              }}
            >
              {miniCopy.beginnerExplanation}
            </p>
          </div>
        )}

        {/* MODE B: TRAPS & PRO TIPS (IN-PLACE FADE SWAP) */}
        {renderedMode === 'traps' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.8rem',
            }}
          >
            {coachBlueprint.calloutText && (
              <div
                className="apple-inner-white-card"
                style={{
                  padding: '0.9rem 1.05rem',
                  fontSize: '0.9375rem',
                  lineHeight: 1.5,
                  color: '#1D1D1F',
                }}
              >
                <strong style={{ fontWeight: 600 }}>
                  {coachBlueprint.calloutBadge ?? 'Trap to avoid'}:{' '}
                </strong>
                <span style={{ color: '#6E6E73' }}>{coachBlueprint.calloutText}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              {step.how_to_complete.map((micro, idx) => {
                const checked = checkedMicroSet.has(idx);
                return (
                  <label
                    key={`${step.step_id}-tip-${idx}`}
                    className="apple-inner-white-card"
                    style={{
                      padding: '0.68rem 0.95rem',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.65rem',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      lineHeight: 1.45,
                      color: checked ? '#6E6E73' : '#1D1D1F',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleMicroStep(idx)}
                      className="hoco-checkbox"
                      style={{ width: '18px', height: '18px', marginTop: '2px' }}
                    />
                    <span
                      style={{
                        textDecoration: checked ? 'line-through' : 'none',
                        flex: 1,
                      }}
                    >
                      {micro.instruction}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* MODE C: NEED HELP? (3-PATH RESCUE INSIDE CENTER STAGE) */}
        {renderedMode === 'help' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {helpSubPath === null && (
              <>
                <button
                  type="button"
                  onClick={() => setHelpSubPath('paperwork')}
                  className="apple-inner-white-card"
                  style={{
                    padding: '0.9rem 1.1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    color: '#1D1D1F',
                  }}
                >
                  1. Where do I apply / get missing paperwork? →
                </button>
                <button
                  type="button"
                  onClick={() => setHelpSubPath('waiting')}
                  className="apple-inner-white-card"
                  style={{
                    padding: '0.9rem 1.1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    color: '#1D1D1F',
                  }}
                >
                  2. Waiting on a lender, counselor, or county office →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHelpSubPath('microstep');
                    setTimerSeconds(FIVE_MINUTES_SECONDS);
                    setIsTimerRunning(true);
                  }}
                  className="apple-inner-white-card"
                  style={{
                    padding: '0.9rem 1.1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    color: '#1D1D1F',
                  }}
                >
                  3. Give me one 5-minute tiny step →
                </button>
              </>
            )}

            {helpSubPath === 'paperwork' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={() => setHelpSubPath(null)}
                  className="btn-utility-quiet"
                  style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF' }}
                >
                  ← All Help Options
                </button>
                {orderedPortals.map((portal) => (
                  <div
                    key={portal.id}
                    className="apple-inner-white-card"
                    style={{ padding: '0.85rem 1rem' }}
                  >
                    <div
                      style={{
                        fontSize: '0.92rem',
                        fontWeight: 600,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      {portal.title}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {portal.links.map((lnk) => (
                        <a
                          key={lnk.url}
                          href={lnk.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: '0.8125rem',
                            fontWeight: 600,
                            color: '#1B4332',
                            backgroundColor: '#F5F5F7',
                            padding: '0.28rem 0.65rem',
                            borderRadius: '9999px',
                            textDecoration: 'none',
                          }}
                        >
                          {lnk.label} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {helpSubPath === 'waiting' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setHelpSubPath(null)}
                    className="btn-utility-quiet"
                    style={{ backgroundColor: '#FFFFFF' }}
                  >
                    ← All Help Options
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="btn-secondary-clean"
                    style={{
                      backgroundColor: '#FFFFFF',
                      minHeight: '44px',
                      padding: '0.45rem 0.95rem',
                      fontSize: '0.84375rem',
                    }}
                  >
                    {copiedScript ? 'Copied' : 'Copy Follow-Up Script'}
                  </button>
                </div>

                <div
                  className="apple-inner-white-card"
                  style={{
                    padding: '0.85rem 1rem',
                    fontSize: '0.85rem',
                    lineHeight: 1.5,
                    color: '#1D1D1F',
                  }}
                >
                  <strong>Subject:</strong> {coachBlueprint.followUpSubject}
                  <div style={{ color: '#6E6E73', marginTop: '0.35rem' }}>
                    {coachBlueprint.followUpScript}
                  </div>
                </div>

                {!isCompleted && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() =>
                        onSetWaitingOnPartner(step.step_id, !isWaitingOnPartner)
                      }
                      className="btn-secondary-clean"
                      style={{
                        backgroundColor: '#FFFFFF',
                        minHeight: '44px',
                        padding: '0.45rem 0.95rem',
                        fontSize: '0.8125rem',
                      }}
                    >
                      {isWaitingOnPartner
                        ? '✓ Waiting Badged on Roadmap (Clear)'
                        : 'Flag "Waiting on Partner" on Roadmap'}
                    </button>

                    {parallelMomentumStep && (
                      <button
                        type="button"
                        onClick={() => {
                          onSetWaitingOnPartner(step.step_id, true);
                          onGoToNextStep(parallelMomentumStep.step_id);
                        }}
                        className="btn-done-pill"
                        style={{ minHeight: '44px', fontSize: '0.8125rem' }}
                      >
                        Switch to Parallel Step {getMiniStepCode(parallelMomentumStep.step_id)} →
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {helpSubPath === 'microstep' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setHelpSubPath(null);
                    setIsTimerRunning(false);
                  }}
                  className="btn-utility-quiet"
                  style={{ alignSelf: 'flex-start', backgroundColor: '#FFFFFF' }}
                >
                  ← All Help Options
                </button>

                <div
                  className="apple-inner-white-card"
                  style={{ padding: '1rem 1.15rem', textAlign: 'center' }}
                >
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 500,
                      color: '#1D1D1F',
                      lineHeight: 1.45,
                      marginBottom: '0.75rem',
                    }}
                  >
                    {coachBlueprint.fiveMinuteAction}
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: '1.85rem',
                      fontWeight: 600,
                      color: '#1D1D1F',
                      marginBottom: '0.6rem',
                    }}
                  >
                    {formattedTimer}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setIsTimerRunning((r) => !r)}
                      className="btn-secondary-clean"
                      style={{ minHeight: '44px', padding: '0.45rem 1.05rem' }}
                    >
                      {isTimerRunning ? 'Pause' : 'Start'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsTimerRunning(false);
                        setTimerSeconds(FIVE_MINUTES_SECONDS);
                      }}
                      className="btn-utility-quiet"
                      style={{ minHeight: '44px' }}
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE D: < 620 CREDIT SCORE BOOSTER (ONLY ON CREDIT STEPS VIA BUTTON) */}
        {renderedMode === 'booster' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div
              className="apple-inner-white-card"
              style={{
                padding: '0.75rem 1rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#1D1D1F',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={isCreditBoosterActive}
                  onChange={(e) => onToggleUnder620(e.target.checked)}
                  className="hoco-checkbox"
                  style={{ width: '18px', height: '18px', marginTop: 0 }}
                />
                <span>My score is under 620 (Current: {evaluatedCreditScore})</span>
              </label>

              <span
                className="tabular-nums"
                style={{ fontSize: '0.78rem', fontWeight: 600, color: '#1B4332' }}
              >
                Targets: 620 SDLP · 640 MMP
              </span>
            </div>

            {spouseShieldCandidate && (
              <button
                type="button"
                onClick={() => onSwitchApplicantMode(spouseShieldCandidate.mode)}
                className="btn-done-pill"
                style={{ alignSelf: 'flex-start', minHeight: '44px', fontSize: '0.8125rem' }}
              >
                {spouseShieldCandidate.label}
              </button>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {CREDIT_BOOSTER_STEPS.map((b, idx) => {
                const checked = checkedBoosterSet.has(idx);
                return (
                  <label
                    key={b.code}
                    className="apple-inner-white-card"
                    style={{
                      padding: '0.65rem 0.9rem',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.6rem',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      lineHeight: 1.4,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleBoosterStep(idx)}
                      className="hoco-checkbox"
                      style={{ width: '18px', height: '18px', marginTop: '2px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, color: '#1D1D1F' }}>
                        {b.code}: {b.title}
                      </span>{' '}
                      <span style={{ color: '#6E6E73' }}>({b.timelineBadge})</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 4. ACTION BAR BELOW CENTER STAGE */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.95rem',
        }}
      >
        {/* Primary CTA or Locked Frosted-Glass Button */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.65rem',
          }}
        >
          {isLocked ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              data-locked-completion="true"
              className="btn-locked-frosted"
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>Locked · Complete Step {firstPrereqCode} first</span>
            </button>
          ) : isCompleted ? (
            <>
              <button
                type="button"
                onClick={() => onUndoComplete(step.step_id)}
                className="btn-secondary-clean"
              >
                Undo
              </button>

              {nextSequentialStep && nextStepCode ? (
                <button
                  type="button"
                  onClick={() => onGoToNextStep(nextSequentialStep.step_id)}
                  className="btn-sage-3d"
                >
                  <span>Next: Step {nextStepCode} →</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onFinishJourney}
                  className="btn-sage-3d"
                >
                  <span>Finish Journey →</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onMarkComplete(step.step_id)}
              className="btn-sage-3d"
            >
              <span>Mark Step {miniCopy.code} Complete</span>
            </button>
          )}
        </div>

        {/* Secondary In-Place Disclosure Pill Buttons */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
          }}
        >
          <button
            type="button"
            onClick={() =>
              swapCenterStage(renderedMode === 'traps' ? 'process' : 'traps')
            }
            aria-pressed={renderedMode === 'traps'}
            className={`btn-secondary-clean ${
              renderedMode === 'traps' ? 'btn-secondary-active' : ''
            }`}
            style={{ minHeight: '44px', padding: '0.5rem 1.05rem', fontSize: '0.875rem' }}
          >
            Traps &amp; Pro Tips
          </button>

          <button
            type="button"
            onClick={() =>
              swapCenterStage(renderedMode === 'help' ? 'process' : 'help')
            }
            aria-pressed={renderedMode === 'help'}
            className={`btn-secondary-clean ${
              renderedMode === 'help' ? 'btn-secondary-active' : ''
            }`}
            style={{ minHeight: '44px', padding: '0.5rem 1.05rem', fontSize: '0.875rem' }}
          >
            Need Help?
          </button>

          {isCreditStep && (
            <button
              type="button"
              onClick={() =>
                swapCenterStage(
                  renderedMode === 'booster' ? 'process' : 'booster'
                )
              }
              aria-pressed={renderedMode === 'booster'}
              className={`btn-secondary-clean ${
                renderedMode === 'booster' ? 'btn-secondary-active' : ''
              }`}
              style={{ minHeight: '44px', padding: '0.5rem 1.05rem', fontSize: '0.875rem' }}
            >
              {isCreditBoosterActive && (
                <span
                  aria-hidden="true"
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '9999px',
                    backgroundColor: '#66BB6A',
                  }}
                />
              )}
              <span>Credit &lt; 620 Booster</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
