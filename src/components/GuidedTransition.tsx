import React, { useEffect, useMemo, useRef } from 'react';
import { buildGuidedTransitionCopy } from '../data/roadmapGraph';
import type { Step } from '../types/dataContract';

export interface GuidedTransitionProps {
  previousStep: Step | null;
  nextStep: Step;
  wasPreviousCompleted?: boolean;
  newlyUnlockedTitles?: string[];
  completedPhaseTitle?: string | null;
  completedPhaseOrder?: number | null;
  totalPhasesCount?: number;
  overallProgressPercent?: number;
  onStart: () => void;
}

export const GuidedTransition: React.FC<GuidedTransitionProps> = ({
  previousStep,
  nextStep,
  wasPreviousCompleted = true,
  newlyUnlockedTitles = [],
  completedPhaseTitle = null,
  completedPhaseOrder = null,
  totalPhasesCount = 4,
  overallProgressPercent = 0,
  onStart,
}) => {
  const startButtonRef = useRef<HTMLButtonElement | null>(null);

  const copy = useMemo(
    () =>
      buildGuidedTransitionCopy(
        previousStep,
        nextStep,
        wasPreviousCompleted
      ),
    [previousStep, nextStep, wasPreviousCompleted]
  );

  useEffect(() => {
    startButtonRef.current?.focus();
  }, [nextStep.step_id]);

  return (
    <section
      aria-label="Guided step transition"
      className="hoco-transition-stage guided-transition-enter"
    >
      {completedPhaseTitle && (
        <div
          role="status"
          className="tabular-nums"
          style={{
            marginBottom: '1.35rem',
            borderRadius: '22px',
            backgroundColor: '#F5F5F7',
            border: '1px solid rgba(102, 187, 106, 0.36)',
            padding: '1rem 1.4rem',
            maxWidth: '38rem',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#1B4332',
              marginBottom: '0.25rem',
            }}
          >
            Step {completedPhaseOrder ?? ''} of {totalPhasesCount} Complete ·{' '}
            {overallProgressPercent}% Q1 Readiness
          </div>
          <div
            style={{
              fontSize: '1.05rem',
              fontWeight: 600,
              color: '#1D1D1F',
              lineHeight: 1.45,
            }}
          >
            Milestone unlocked — you finished {completedPhaseTitle} and are
            right on pace for Howard County’s end-of-January Q1 enrollment
            target!
          </div>
        </div>
      )}

      {newlyUnlockedTitles.length > 0 && (
        <div
          role="status"
          style={{
            marginBottom: '2rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderRadius: '9999px',
            padding: '0.45rem 1.1rem',
            fontSize: '0.875rem',
            fontWeight: 500,
            backgroundColor: 'rgba(165, 214, 167, 0.24)',
            color: '#1B4332',
            border: '1px solid rgba(102, 187, 106, 0.32)',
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
            <path d="M20 6L9 17l-5-5" />
          </svg>
          <span>Unlocked: {newlyUnlockedTitles.join(' · ')}</span>
        </div>
      )}

      <p
        style={{
          fontSize: 'clamp(24px, 3.2vw, 32px)',
          fontWeight: 400,
          lineHeight: 1.48,
          letterSpacing: '-0.018em',
          color: '#1D1D1F',
          margin: '0 0 2.75rem 0',
          maxWidth: '43rem',
        }}
      >
        {copy.openingText}
        {copy.previousStepTitle ? (
          <strong style={{ fontWeight: 600, color: '#1D1D1F' }}>
            {copy.previousStepTitle}
          </strong>
        ) : null}
        {copy.bridgeText}
        <strong style={{ fontWeight: 600, color: '#1D1D1F' }}>
          {copy.nextStepTitle}
        </strong>
        {copy.requirementPrefix}
        <span style={{ color: '#6E6E73' }}>{copy.briefRequirement}</span>
        {copy.closingText}
      </p>

      <button
        ref={startButtonRef}
        type="button"
        onClick={onStart}
        className="btn-sage-3d"
        style={{
          minWidth: '168px',
          fontSize: '1.125rem',
          padding: '1.05rem 2.4rem',
        }}
      >
        <span>{copy.ctaLabel}</span>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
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
    </section>
  );
};
