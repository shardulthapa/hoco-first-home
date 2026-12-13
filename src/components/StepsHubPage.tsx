import React from 'react';
import { getParentStepCopy } from '../data/uxCopy';
import type { ComputedStepNode, PhaseProgressSummary } from '../types/dataContract';

export interface StepsHubPageProps {
  phasesProgress: PhaseProgressSummary[];
  computedSteps: ComputedStepNode[];
  onSelectParentStep: (phaseId: string) => void;
}

export const StepsHubPage: React.FC<StepsHubPageProps> = ({
  phasesProgress,
  computedSteps,
  onSelectParentStep,
}) => {
  return (
    <main
      aria-labelledby="steps-hub-heading"
      className="hoco-zero-scroll-stage hoco-view-fade"
    >
      <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
        <h1
          id="steps-hub-heading"
          className="apple-step-headline"
          style={{ fontSize: 'clamp(32px, 4vw, 42px)' }}
        >
          Your 4 Homebuyer Steps
        </h1>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.1rem',
        }}
      >
        {phasesProgress.map((item) => {
          const copy = getParentStepCopy(item.phaseId);
          const groupSteps = computedSteps.filter(
            (s) => s.phase_id === item.phaseId
          );
          const isCompleted = item.percent === 100;
          const hasAnyUnlocked = groupSteps.some((s) => s.status !== 'locked');
          const statusLabel = isCompleted
            ? 'Completed'
            : hasAnyUnlocked
            ? 'Unlocked'
            : 'Locked';

          return (
            <button
              key={item.phaseId}
              type="button"
              onClick={() => onSelectParentStep(item.phaseId)}
              data-parent-step={copy.stepNumber}
              className="apple-bento-card"
              style={{
                padding: '1.5rem 1.55rem',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '1.15rem',
                transition:
                  'transform 200ms cubic-bezier(0.25, 1, 0.5, 1), background-color 200ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    marginBottom: '0.55rem',
                  }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '0.78125rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#6E6E73',
                    }}
                  >
                    Step {copy.stepNumber}
                  </span>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.32rem',
                      borderRadius: '9999px',
                      padding: '0.2rem 0.65rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: isCompleted
                        ? 'rgba(165, 214, 167, 0.34)'
                        : hasAnyUnlocked
                        ? '#FFFFFF'
                        : 'rgba(0, 0, 0, 0.05)',
                      color: isCompleted
                        ? '#1B4332'
                        : hasAnyUnlocked
                        ? '#1D1D1F'
                        : '#6E6E73',
                    }}
                  >
                    {isCompleted ? (
                      <svg
                        aria-hidden="true"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    ) : !hasAnyUnlocked ? (
                      <svg
                        aria-hidden="true"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="4" y="11" width="16" height="10" rx="2.5" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    ) : null}
                    {statusLabel}
                  </span>
                </div>

                <h2
                  style={{
                    fontSize: '1.375rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: '#1D1D1F',
                    margin: 0,
                    lineHeight: 1.25,
                  }}
                >
                  {copy.shortTitle}
                </h2>
              </div>

              <div>
                <div
                  className="tabular-nums"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.84375rem',
                    fontWeight: 600,
                    color: '#6E6E73',
                    marginBottom: '0.45rem',
                  }}
                >
                  <span>
                    {item.completed} of {item.total}
                  </span>
                  <span>{item.percent}%</span>
                </div>

                <div
                  style={{
                    height: '6px',
                    width: '100%',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '9999px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${item.percent}%`,
                      background:
                        'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)',
                      borderRadius: '9999px',
                      transition: 'width 400ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
};
