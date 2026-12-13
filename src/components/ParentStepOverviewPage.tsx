import React from 'react';
import { getParentStepCopy } from '../data/uxCopy';
import type { PhaseProgressSummary } from '../types/dataContract';

export interface ParentStepOverviewPageProps {
  phaseProgress: PhaseProgressSummary;
  totalParentSteps: number;
  onLetsStart: () => void;
  onBackToHub: () => void;
}

export const ParentStepOverviewPage: React.FC<ParentStepOverviewPageProps> = ({
  phaseProgress,
  totalParentSteps,
  onLetsStart,
  onBackToHub,
}) => {
  const copy = getParentStepCopy(phaseProgress.phaseId);

  return (
    <main
      aria-labelledby="parent-step-overview-heading"
      className="hoco-zero-scroll-stage hoco-view-fade"
    >
      {/* Compact Step Progress Row */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.55rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={onBackToHub}
              className="btn-utility-quiet"
            >
              ← Steps
            </button>
            <span
              className="tabular-nums"
              style={{
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: '#6E6E73',
              }}
            >
              Step {copy.stepNumber} of {totalParentSteps} · {copy.shortTitle}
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
          aria-label={`Step ${copy.stepNumber} progress: ${phaseProgress.percent}%`}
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

      {/* Centered Concise Heading + Larger Plain-English Overview + Single Tactile CTA */}
      <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
        <h1
          id="parent-step-overview-heading"
          className="apple-step-headline"
          style={{
            fontSize: 'clamp(32px, 4vw, 42px)',
            marginBottom: '1.35rem',
          }}
        >
          {copy.overviewHeadline}
        </h1>

        <p
          className="apple-body-muted"
          style={{
            fontSize: 'clamp(20px, 2.2vw, 24px)',
            lineHeight: 1.55,
            margin: '0 auto 2.5rem',
            maxWidth: '36rem',
          }}
        >
          {copy.overviewBody}
        </p>

        <button
          type="button"
          onClick={onLetsStart}
          className="btn-sage-3d"
          style={{
            minWidth: '188px',
            fontSize: '1.0625rem',
            padding: '1rem 2.3rem',
          }}
        >
          <span>Let’s Start</span>
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </main>
  );
};
