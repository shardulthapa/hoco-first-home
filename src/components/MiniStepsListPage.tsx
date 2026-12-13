import React from 'react';
import { getMiniStepCode, getMiniStepCopy, getParentStepCopy } from '../data/uxCopy';
import type { ComputedStepNode, PhaseProgressSummary } from '../types/dataContract';

export interface MiniStepsListPageProps {
  phaseProgress: PhaseProgressSummary;
  totalParentSteps: number;
  miniSteps: ComputedStepNode[];
  activeStepId: string;
  onSelectMiniStep: (stepId: string) => void;
  onBackToOverview: () => void;
}

export const MiniStepsListPage: React.FC<MiniStepsListPageProps> = ({
  phaseProgress,
  totalParentSteps,
  miniSteps,
  activeStepId,
  onSelectMiniStep,
  onBackToOverview,
}) => {
  const parentCopy = getParentStepCopy(phaseProgress.phaseId);

  return (
    <main
      aria-labelledby="mini-steps-list-heading"
      className="hoco-zero-scroll-stage hoco-view-fade"
    >
      {/* Compact Step Progress Row */}
      <div style={{ marginBottom: '1.75rem' }}>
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
              onClick={onBackToOverview}
              className="btn-utility-quiet"
            >
              ← Overview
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

      <h1
        id="mini-steps-list-heading"
        className="apple-step-headline"
        style={{
          fontSize: 'clamp(28px, 3.5vw, 36px)',
          marginBottom: '1.25rem',
        }}
      >
        Step {parentCopy.stepNumber} Tasks
      </h1>

      {/* Ordered Tactile Mini-Step Blocks */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.7rem',
        }}
      >
        {miniSteps.map((node) => {
          const miniCopy = getMiniStepCopy(node.step_id);
          const isCompleted = node.status === 'completed';
          const isLocked = node.status === 'locked';
          const isActive = node.step_id === activeStepId;
          const firstPrereq =
            node.earliestReadyPrerequisite ?? node.unmetPrerequisites[0] ?? null;
          const firstPrereqCode = firstPrereq
            ? getMiniStepCode(firstPrereq.step_id)
            : '';

          return (
            <button
              key={node.step_id}
              type="button"
              data-mini-step-code={miniCopy.code}
              data-mini-step-status={node.status}
              onClick={() => onSelectMiniStep(node.step_id)}
              className={
                isLocked ? 'mini-step-card-locked' : 'apple-bento-card'
              }
              style={{
                width: '100%',
                minHeight: '60px',
                borderRadius: '20px',
                padding: '1.05rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                cursor: 'pointer',
                textAlign: 'left',
                backgroundColor: isCompleted
                  ? 'rgba(165, 214, 167, 0.2)'
                  : isActive && !isLocked
                  ? '#FFFFFF'
                  : undefined,
                border: isCompleted
                  ? '1px solid rgba(102, 187, 106, 0.4)'
                  : isActive && !isLocked
                  ? '1.5px solid #1D1D1F'
                  : undefined,
                boxShadow:
                  isActive && !isLocked
                    ? '0 4px 16px rgba(0, 0, 0, 0.06)'
                    : undefined,
                transition:
                  'transform 180ms cubic-bezier(0.25, 1, 0.5, 1), background-color 180ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '2.6rem',
                    height: '2rem',
                    borderRadius: '10px',
                    fontSize: '0.875rem',
                    fontWeight: 700,
                    backgroundColor: isCompleted
                      ? '#A5D6A7'
                      : isLocked
                      ? 'rgba(0, 0, 0, 0.06)'
                      : '#FFFFFF',
                    color: isCompleted
                      ? '#1B4332'
                      : isLocked
                      ? '#6E6E73'
                      : '#1D1D1F',
                    flexShrink: 0,
                  }}
                >
                  {miniCopy.code}
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: '1.0625rem',
                      fontWeight: 600,
                      letterSpacing: '-0.014em',
                      color: isLocked ? '#6E6E73' : '#1D1D1F',
                      lineHeight: 1.3,
                    }}
                  >
                    {miniCopy.shortTitle}
                  </div>
                  {isLocked && firstPrereqCode && (
                    <div
                      style={{
                        fontSize: '0.8125rem',
                        color: '#6E6E73',
                        marginTop: '0.18rem',
                      }}
                    >
                      Unlocks after Step {firstPrereqCode}
                    </div>
                  )}
                </div>
              </div>

              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  color: isCompleted
                    ? '#1B4332'
                    : isLocked
                    ? '#6E6E73'
                    : '#1D1D1F',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                {isCompleted ? (
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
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
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="4" y="11" width="16" height="10" rx="2.5" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                ) : (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
};
