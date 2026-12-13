import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ApplicantMode, HouseholdInputs } from '../types/dataContract';

export interface CreditBoosterStepItem {
  code: 'Step A' | 'Step B' | 'Step C' | 'Step D' | 'Step E';
  title: string;
  boostBadge: string;
  timelineBadge: string;
  guidance: string;
  resourceLabel?: string;
  resourceUrl?: string;
}

export const CREDIT_BOOSTER_STEPS: readonly CreditBoosterStepItem[] = [
  {
    code: 'Step A',
    title: 'Pay Credit Cards Below 10% Utilization',
    boostBadge: 'Biggest Fast Jump: ~15–40 pts',
    timelineBadge: '1 cycle (5–30 days)',
    guidance:
      "Pay revolving credit card balances down below 10% (and at least under 30%) of each card's limit before the monthly statement closing date—not just the due date.",
  },
  {
    code: 'Step B',
    title: 'Ask Your Lender for a "Rapid Rescore"',
    boostBadge: 'Fast FICO 2/4/5 Update',
    timelineBadge: '3–5 Business Days',
    guidance:
      'Consumers cannot trigger a rapid rescore alone—once you pay down a card balance, get a PDF payment confirmation or statement and ask your MMP-approved lender to submit a Rapid Rescore to update your FICO 2/4/5 score in 3–5 days instead of waiting a month.',
    resourceLabel: 'Find an MMP-Approved Participating Lender',
    resourceUrl: 'https://mmp.maryland.gov/Pages/Find-A-Lender.aspx',
  },
  {
    code: 'Step C',
    title: 'Add as an Authorized User on a Clean, Low-Balance Card',
    boostBadge: '~10–30 pts potential',
    timelineBadge: '15–30 Days',
    guidance:
      'If your spouse or a trusted relative has an older credit card with zero late payments and under 10% balance, being added as an authorized user can boost your score once the next statement reports.',
  },
  {
    code: 'Step D',
    title: 'Audit All 3 Reports for Errors & Medical/Paid Collections',
    boostBadge: '~10–50+ pts if error cleared',
    timelineBadge: '5–30 Days',
    guidance:
      'Download your free Equifax, Experian, and TransUnion reports at AnnualCreditReport.com, circle any wrong balances, closed cards still showing open, or paid collections still showing unpaid, and dispute them immediately (and provide proof to your lender for a rapid rescore).',
    resourceLabel: 'AnnualCreditReport.com (Free Weekly Official Reports)',
    resourceUrl: 'https://www.annualcreditreport.com',
  },
  {
    code: 'Step E',
    title: 'Freeze New Credit & Protect Your Score ("3 Rules Before Closing")',
    boostBadge: 'Protects +5–15 pts',
    timelineBadge: 'Day 1 through Closing',
    guidance:
      '(1) Never close old zero-balance credit cards, (2) do not apply for new credit cards, furniture financing, or auto loans, and (3) group all mortgage lender credit pulls within a 14-day window so they count as one inquiry.',
  },
];

export interface CreditBoosterPlanProps {
  evaluatedCreditScore: number;
  householdInputs: HouseholdInputs;
  checkedBoosterSteps: number[];
  onToggleBoosterStep: (index: number) => void;
  onUpdateActiveScore: (nextScore: number) => void;
  onSwitchToSingleSpouse?: (mode: ApplicantMode) => void;
  onOpenWhatIf: () => void;
  onDone: () => void;
}

const BOOSTER_FADE_IDLE_MS = 10000;
const BOOSTER_FADE_TRANSITION_MS = 800;
const SCALE_MIN = 500;
const SCALE_MAX = 680;

type BoosterFadeLifecycle = 'visible' | 'fading-out' | 'hidden';

export const CreditBoosterPlan: React.FC<CreditBoosterPlanProps> = ({
  evaluatedCreditScore,
  householdInputs,
  checkedBoosterSteps,
  onToggleBoosterStep,
  onUpdateActiveScore,
  onSwitchToSingleSpouse,
  onOpenWhatIf,
  onDone,
}) => {
  const [lifecycle, setLifecycle] = useState<BoosterFadeLifecycle>('visible');
  const [isEntering, setIsEntering] = useState<boolean>(true);
  const [remainingMs, setRemainingMs] = useState<number>(BOOSTER_FADE_IDLE_MS);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState<boolean>(false);

  const fadeOutTimeoutRef = useRef<number | null>(null);
  const checklistRef = useRef<HTMLDivElement | null>(null);

  const isPaused = isHovered || isFocusedWithin;

  const clearFadeOutTimeout = useCallback(() => {
    if (fadeOutTimeoutRef.current !== null) {
      window.clearTimeout(fadeOutTimeoutRef.current);
      fadeOutTimeoutRef.current = null;
    }
  }, []);

  // Silky 0.8s Apple fade-in on mount
  useEffect(() => {
    clearFadeOutTimeout();
    setLifecycle('visible');
    setIsEntering(true);
    setRemainingMs(BOOSTER_FADE_IDLE_MS);

    let raf2: number | null = null;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setIsEntering(false);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2 !== null) {
        window.cancelAnimationFrame(raf2);
      }
      clearFadeOutTimeout();
    };
  }, [clearFadeOutTimeout]);

  // Calm 10-second idle countdown (pauses automatically on hover, focus, or interaction)
  useEffect(() => {
    if (lifecycle !== 'visible' || isEntering || isPaused) {
      return;
    }

    let lastTick = Date.now();
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTick;
      lastTick = now;
      setRemainingMs((prev) => Math.max(0, prev - elapsed));
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [lifecycle, isEntering, isPaused]);

  // Pure StrictMode-safe transition into fading-out
  useEffect(() => {
    if (
      lifecycle === 'visible' &&
      !isEntering &&
      !isPaused &&
      remainingMs <= 0
    ) {
      setLifecycle('fading-out');
    }
  }, [lifecycle, isEntering, isPaused, remainingMs]);

  useEffect(() => {
    if (lifecycle !== 'fading-out') {
      return;
    }
    if (isPaused) {
      clearFadeOutTimeout();
      setLifecycle('visible');
      setRemainingMs(BOOSTER_FADE_IDLE_MS);
      return;
    }

    fadeOutTimeoutRef.current = window.setTimeout(() => {
      setLifecycle('hidden');
      fadeOutTimeoutRef.current = null;
    }, BOOSTER_FADE_TRANSITION_MS);

    return () => {
      clearFadeOutTimeout();
    };
  }, [lifecycle, isPaused, clearFadeOutTimeout]);

  const handleReplay = useCallback(() => {
    clearFadeOutTimeout();
    setRemainingMs(BOOSTER_FADE_IDLE_MS);
    setIsEntering(true);
    setLifecycle('visible');

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setIsEntering(false);
      });
    });
  }, [clearFadeOutTimeout]);

  const handleInteractionRefresh = useCallback(() => {
    if (lifecycle === 'fading-out') {
      clearFadeOutTimeout();
      setLifecycle('visible');
    }
    setRemainingMs(BOOSTER_FADE_IDLE_MS);
  }, [lifecycle, clearFadeOutTimeout]);

  const handleBlurCapture = useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      const nextFocused = e.relatedTarget as Node | null;
      if (
        checklistRef.current &&
        nextFocused &&
        checklistRef.current.contains(nextFocused)
      ) {
        return;
      }
      setIsFocusedWithin(false);
    },
    []
  );

  const checkedSet = useMemo(
    () => new Set(checkedBoosterSteps),
    [checkedBoosterSteps]
  );

  // Clamp display score cleanly for the 500–680 milestone bar
  const clampedSliderScore = Math.max(
    SCALE_MIN,
    Math.min(SCALE_MAX, evaluatedCreditScore)
  );
  const progressFillPercent = Math.max(
    3,
    Math.min(
      100,
      ((clampedSliderScore - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100
    )
  );
  const marker620Percent = ((620 - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
  const marker640Percent = ((640 - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;

  const ptsTo620 = Math.max(0, 620 - evaluatedCreditScore);
  const ptsTo640 = Math.max(0, 640 - evaluatedCreditScore);

  // Detect live spouse credit-shield opportunity (one adult >= 640 while the other is < 620)
  const spouseShieldCandidate = useMemo((): {
    qualifyingAdultLabel: string;
    qualifyingScore: number;
    rebuildingAdultLabel: string;
    rebuildingScore: number;
    recommendedMode: ApplicantMode;
  } | null => {
    const a1 = householdInputs.adult1MiddleFico;
    const a2 = householdInputs.adult2MiddleFico;
    if (a1 >= 640 && a2 < 620 && householdInputs.adult1IncomeUsd > 0) {
      return {
        qualifyingAdultLabel: 'Adult 1',
        qualifyingScore: a1,
        rebuildingAdultLabel: 'Adult 2',
        rebuildingScore: a2,
        recommendedMode: 'single_adult_1',
      };
    }
    if (a2 >= 640 && a1 < 620 && householdInputs.adult2IncomeUsd > 0) {
      return {
        qualifyingAdultLabel: 'Adult 2',
        qualifyingScore: a2,
        rebuildingAdultLabel: 'Adult 1',
        rebuildingScore: a1,
        recommendedMode: 'single_adult_2',
      };
    }
    return null;
  }, [householdInputs]);

  const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));
  const isOpacityZero = isEntering || lifecycle === 'fading-out';

  return (
    <section
      aria-labelledby="credit-booster-heading"
      className="guided-transition-enter"
      style={{
        margin: '1.75rem 0 2.25rem 0',
      }}
    >
      {/* 1. Encouraging Apple Soft-Gray Guided Banner & Interactive 620 / 640 Score-Target Bar */}
      <div
        className="apple-bento-card"
        style={{
          padding: '1.75rem',
          marginBottom: '1.35rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            marginBottom: '0.85rem',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              borderRadius: '9999px',
              padding: '0.32rem 0.85rem',
              fontSize: '0.78125rem',
              fontWeight: 600,
              backgroundColor: 'rgba(165, 214, 167, 0.28)',
              color: '#1B4332',
              border: '1px solid rgba(102, 187, 106, 0.34)',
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
            Credit Booster Active · 5 to 30 Day Action Plan
          </span>

          <span
            className="tabular-nums"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: '#6E6E73',
            }}
          >
            {checkedSet.size} of {CREDIT_BOOSTER_STEPS.length} actions checked
          </span>
        </div>

        <h2
          id="credit-booster-heading"
          style={{
            fontSize: 'clamp(22px, 2.6vw, 28px)',
            fontWeight: 600,
            letterSpacing: '-0.022em',
            lineHeight: 1.32,
            color: '#1D1D1F',
            margin: '0 0 1.35rem 0',
          }}
        >
          You’re close — most Howard County &amp; Maryland programs unlock at
          620–640+. Here are the fastest, proven steps to boost your mortgage
          score in 5 to 30 days.
        </h2>

        {/* Interactive Score-Target Milestone Tracker Card */}
        <div
          className="apple-inner-white-card"
          style={{
            padding: '1.35rem 1.4rem',
            marginBottom: '1.1rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '0.75rem',
              marginBottom: '0.9rem',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Current Middle Mortgage FICO (2 / 4 / 5)
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '2rem',
                  fontWeight: 600,
                  letterSpacing: '-0.025em',
                  color: '#1D1D1F',
                  lineHeight: 1.15,
                  marginTop: '0.2rem',
                }}
              >
                {evaluatedCreditScore}
              </div>
            </div>

            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <span
                style={{
                  borderRadius: '9999px',
                  padding: '0.32rem 0.85rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  backgroundColor:
                    ptsTo620 === 0 ? 'rgba(165, 214, 167, 0.28)' : '#F5F5F7',
                  color: ptsTo620 === 0 ? '#1B4332' : '#1D1D1F',
                  border: '1px solid rgba(0, 0, 0, 0.05)',
                }}
              >
                {ptsTo620 === 0
                  ? '✓ 620 Unlocked (SDLP / MIHU)'
                  : `+${ptsTo620} pts to 620 (SDLP / MIHU)`}
              </span>

              <span
                style={{
                  borderRadius: '9999px',
                  padding: '0.32rem 0.85rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  backgroundColor:
                    ptsTo640 === 0 ? 'rgba(165, 214, 167, 0.28)' : '#F5F5F7',
                  color: ptsTo640 === 0 ? '#1B4332' : '#6E6E73',
                  border: '1px solid rgba(0, 0, 0, 0.05)',
                }}
              >
                {ptsTo640 === 0
                  ? '✓ 640 Unlocked (Maryland MMP)'
                  : `+${ptsTo640} pts to 640 (Maryland MMP)`}
              </span>
            </div>
          </div>

          {/* Visual Milestone Track with 620 and 640 Pins */}
          <div
            style={{
              position: 'relative',
              paddingTop: '0.35rem',
              paddingBottom: '2.1rem',
            }}
          >
            <div
              style={{
                height: '10px',
                width: '100%',
                backgroundColor: '#F5F5F7',
                borderRadius: '9999px',
                overflow: 'hidden',
                border: '1px solid rgba(0, 0, 0, 0.04)',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressFillPercent}%`,
                  background:
                    evaluatedCreditScore >= 640
                      ? 'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)'
                      : evaluatedCreditScore >= 620
                      ? 'linear-gradient(90deg, #A5D6A7 0%, #81C784 100%)'
                      : 'linear-gradient(90deg, #D1D1D6 0%, #A5D6A7 100%)',
                  borderRadius: '9999px',
                  transition: 'width 320ms cubic-bezier(0.25, 1, 0.5, 1)',
                }}
              />
            </div>

            {/* 620 Exact Vertical Tick Pin (66.67%) */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${marker620Percent}%`,
                top: '0.1rem',
                width: '3px',
                height: '15px',
                borderRadius: '9999px',
                transform: 'translateX(-50%)',
                backgroundColor:
                  evaluatedCreditScore >= 620 ? '#1B4332' : '#1D1D1F',
                pointerEvents: 'none',
              }}
            />

            {/* 620 Label (Right-aligned strictly to the left of 620 pin — zero collision on 320px+ screens) */}
            <span
              className="tabular-nums"
              style={{
                position: 'absolute',
                right: `calc(${100 - marker620Percent}% + 2px)`,
                top: '1.25rem',
                fontSize: '0.71875rem',
                fontWeight: 600,
                color: '#1D1D1F',
                whiteSpace: 'nowrap',
                textAlign: 'right',
                pointerEvents: 'none',
              }}
            >
              620 · SDLP
            </span>

            {/* 640 Exact Vertical Tick Pin (77.78%) */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${marker640Percent}%`,
                top: '0.1rem',
                width: '3px',
                height: '15px',
                borderRadius: '9999px',
                transform: 'translateX(-50%)',
                backgroundColor:
                  evaluatedCreditScore >= 640 ? '#1B4332' : '#6E6E73',
                pointerEvents: 'none',
              }}
            />

            {/* 640 Label (Left-aligned from 640 pin — fits cleanly inside right 22.22% track width) */}
            <span
              className="tabular-nums"
              style={{
                position: 'absolute',
                left: `calc(${marker640Percent}% - 2px)`,
                top: '1.25rem',
                fontSize: '0.71875rem',
                fontWeight: 600,
                color: '#6E6E73',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              640 · MMP
            </span>
          </div>

          {/* Interactive Current Score Slider */}
          <div>
            <label
              htmlFor="booster-current-fico-slider"
              className="tabular-nums"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8125rem',
                color: '#6E6E73',
                marginBottom: '0.35rem',
              }}
            >
              <span>Adjust your current middle FICO score to see exact gap</span>
              <span>500 – 680</span>
            </label>
            <input
              id="booster-current-fico-slider"
              type="range"
              min={SCALE_MIN}
              max={SCALE_MAX}
              step={5}
              value={clampedSliderScore}
              onChange={(e) => onUpdateActiveScore(Number(e.target.value))}
              className="hoco-slider"
            />
          </div>
        </div>

        {/* Single-Applicant Spouse Credit-Shield Reminder */}
        <div
          className="apple-inner-white-card"
          style={{
            padding: '1.05rem 1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.9rem',
          }}
        >
          <div style={{ flex: 1, minWidth: '230px' }}>
            <div
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#1D1D1F',
                marginBottom: '0.2rem',
              }}
            >
              {spouseShieldCandidate
                ? `Immediate Spouse Shortcut Available (${spouseShieldCandidate.qualifyingAdultLabel} is ${spouseShieldCandidate.qualifyingScore})`
                : 'Buying with a spouse? Check the Single-Applicant Shortcut'}
            </div>
            <p
              className="tabular-nums"
              style={{
                fontSize: '0.875rem',
                lineHeight: 1.48,
                color: '#6E6E73',
                margin: 0,
              }}
            >
              {spouseShieldCandidate
                ? `${spouseShieldCandidate.qualifyingAdultLabel} is already at ${spouseShieldCandidate.qualifyingScore} (640+) while ${spouseShieldCandidate.rebuildingAdultLabel} is at ${spouseShieldCandidate.rebuildingScore} (< 620). Test switching to Single Applicant right now while ${spouseShieldCandidate.rebuildingAdultLabel} rebuilds!`
                : 'If one spouse is 640+ and the other is under 620, you can test switching to "Single Applicant" in the What-If simulator right away to lock in grants while the second spouse rebuilds.'}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              flexShrink: 0,
            }}
          >
            {spouseShieldCandidate &&
              householdInputs.applicantMode === 'joint_both_adults' &&
              onSwitchToSingleSpouse && (
                <button
                  type="button"
                  onClick={() =>
                    onSwitchToSingleSpouse(spouseShieldCandidate.recommendedMode)
                  }
                  className="btn-secondary-clean"
                  style={{ minHeight: '38px', padding: '0.45rem 0.95rem' }}
                >
                  Switch
                </button>
              )}

            <button
              type="button"
              onClick={onOpenWhatIf}
              className="btn-secondary-clean"
              style={{ minHeight: '38px', padding: '0.45rem 0.95rem' }}
            >
              What-If
            </button>
          </div>
        </div>
      </div>

      {/* 2. Step-by-Step Interactive "Low-Hanging Fruit" Checklist (Same Silky Fading Action-Card Format) */}
      {lifecycle === 'hidden' ? (
        <div
          className="apple-bento-card"
          style={{
            padding: '2.15rem 1.75rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: '1.05rem',
          }}
        >
          <p
            className="tabular-nums"
            style={{
              fontSize: '1rem',
              lineHeight: 1.5,
              color: '#6E6E73',
              margin: 0,
              maxWidth: '34rem',
            }}
          >
            5-step Credit Score Booster checklist softly hidden to keep your
            screen calm ({checkedSet.size}/{CREDIT_BOOSTER_STEPS.length}{' '}
            completed).
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
            }}
          >
            <button
              type="button"
              onClick={handleReplay}
              className="btn-sage-3d"
              style={{
                minHeight: '50px',
                padding: '0.8rem 1.7rem',
                fontSize: '1rem',
              }}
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
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onDone}
              className="btn-secondary-clean"
              style={{ minHeight: '50px', padding: '0.8rem 1.5rem' }}
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={checklistRef}
          onMouseEnter={() => {
            setIsHovered(true);
            handleInteractionRefresh();
          }}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => {
            setIsFocusedWithin(true);
            handleInteractionRefresh();
          }}
          onBlurCapture={handleBlurCapture}
          onPointerDown={handleInteractionRefresh}
          className={`fade-checklist-container ${
            isOpacityZero ? 'fade-checklist-hidden' : ''
          }`}
        >
          <div
            className="apple-bento-card"
            style={{
              padding: '1.35rem',
            }}
          >
            {/* Header Bar with Calm Auto-Fade / Hover-Pause Readout */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.15rem 0.35rem 1rem',
              }}
            >
              <div
                className="tabular-nums"
                style={{
                  fontSize: '0.96875rem',
                  fontWeight: 600,
                  color: '#1D1D1F',
                  letterSpacing: '-0.01em',
                }}
              >
                Low-Hanging Fruit Action Checklist ({checkedSet.size} of{' '}
                {CREDIT_BOOSTER_STEPS.length})
              </div>

              <div
                aria-live="off"
                className="tabular-nums"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.78125rem',
                  fontWeight: 500,
                  color: isPaused ? '#1B4332' : '#6E6E73',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '6.5px',
                    height: '6.5px',
                    borderRadius: '9999px',
                    backgroundColor: isPaused ? '#66BB6A' : '#86868B',
                  }}
                />
                {isPaused
                  ? 'Paused while reading'
                  : `Calm fade in ${secondsRemaining}s · Hover to pause`}
              </div>
            </div>

            {/* 5 Ordered Credit Booster Action Cards (Steps A–E) */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
              }}
            >
              {CREDIT_BOOSTER_STEPS.map((item, idx) => {
                const isChecked = checkedSet.has(idx);
                const checkboxId = `credit-booster-item-${idx}`;

                return (
                  <div
                    key={item.code}
                    className="apple-inner-white-card"
                    style={{
                      padding: '1.2rem 1.3rem',
                      transition:
                        'background-color 200ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.95rem',
                      }}
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          handleInteractionRefresh();
                          onToggleBoosterStep(idx);
                        }}
                        className="hoco-checkbox"
                      />

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '0.45rem',
                            marginBottom: '0.4rem',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              color: '#1B4332',
                              backgroundColor: 'rgba(165, 214, 167, 0.28)',
                              padding: '0.18rem 0.6rem',
                              borderRadius: '9999px',
                            }}
                          >
                            {item.code}
                          </span>

                          <span
                            className="tabular-nums"
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              color: '#1D1D1F',
                              backgroundColor: '#F5F5F7',
                              padding: '0.18rem 0.65rem',
                              borderRadius: '9999px',
                              border: '1px solid rgba(0, 0, 0, 0.04)',
                            }}
                          >
                            {item.boostBadge}
                          </span>

                          <span
                            className="tabular-nums"
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              color: '#6E6E73',
                              backgroundColor: '#F5F5F7',
                              padding: '0.18rem 0.65rem',
                              borderRadius: '9999px',
                              border: '1px solid rgba(0, 0, 0, 0.04)',
                            }}
                          >
                            {item.timelineBadge}
                          </span>
                        </div>

                        <label
                          htmlFor={checkboxId}
                          style={{
                            display: 'block',
                            fontSize: '1.1875rem',
                            fontWeight: 600,
                            letterSpacing: '-0.015em',
                            lineHeight: 1.38,
                            cursor: 'pointer',
                            color: isChecked ? '#6E6E73' : '#1D1D1F',
                            textDecoration: isChecked ? 'line-through' : 'none',
                            marginBottom: '0.4rem',
                          }}
                        >
                          {item.title}
                        </label>

                        <p
                          style={{
                            fontSize: '1.0625rem',
                            lineHeight: 1.52,
                            color: isChecked ? '#86868B' : '#6E6E73',
                            margin: 0,
                          }}
                        >
                          {item.guidance}
                        </p>

                        {item.resourceUrl && (
                          <div style={{ marginTop: '0.6rem' }}>
                            <a
                              href={item.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                fontSize: '0.9rem',
                                fontWeight: 600,
                                color: '#1B4332',
                                textDecoration: 'none',
                              }}
                            >
                              <span>{item.resourceLabel ?? item.resourceUrl}</span>
                              <svg
                                aria-hidden="true"
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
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

            {/* Bottom Completion Bar with One-Word Soft Light-Green 3D CTA (`Done`) */}
            <div
              style={{
                marginTop: '1.25rem',
                paddingTop: '1.1rem',
                borderTop: '1px solid rgba(0, 0, 0, 0.05)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.85rem',
              }}
            >
              <span
                className="tabular-nums"
                style={{
                  fontSize: '0.9rem',
                  color: '#6E6E73',
                }}
              >
                {checkedSet.size === CREDIT_BOOSTER_STEPS.length
                  ? 'All 5 fast-boost actions checked — ready to resume your main roadmap.'
                  : 'Check off each booster action as you put it in motion, then tap Done to continue.'}
              </span>

              <button
                type="button"
                onClick={onDone}
                className="btn-sage-3d"
                style={{ minWidth: '132px' }}
              >
                <svg
                  aria-hidden="true"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                <span>Done</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
