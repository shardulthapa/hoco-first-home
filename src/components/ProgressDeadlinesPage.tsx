import React from 'react';
import { getMiniStepCode, getMiniStepCopy, getStepDeadlineHealth } from '../data/uxCopy';
import type { ComputedStepNode, ProgressSummary } from '../types/dataContract';

export interface ProgressDeadlinesPageProps {
  overallProgress: ProgressSummary;
  computedSteps: ComputedStepNode[];
  maxAssistanceUsd: number;
  onJumpToMiniStep: (stepId: string) => void;
}

export const ProgressDeadlinesPage: React.FC<ProgressDeadlinesPageProps> = ({
  overallProgress,
  computedSteps,
  maxAssistanceUsd,
  onJumpToMiniStep,
}) => {
  const assistanceLabel =
    maxAssistanceUsd > 0 ? maxAssistanceUsd.toLocaleString() : '40,000';

  return (
    <main
      aria-labelledby="progress-page-heading"
      className="hoco-page-container hoco-view-fade"
    >
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          id="progress-page-heading"
          className="apple-step-headline"
          style={{ fontSize: 'clamp(30px, 3.6vw, 38px)' }}
        >
          Progress &amp; Deadlines
        </h1>
      </div>

      {/* 1 & 2. Ultra-Minimal Summary Card: Completed vs Total, % Complete & Assistance Path */}
      <section
        aria-label="Overall progress summary"
        className="apple-bento-card"
        style={{
          padding: '1.5rem 1.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.85rem',
          }}
        >
          <div
            className="tabular-nums"
            style={{
              fontSize: '1.35rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: '#1D1D1F',
            }}
          >
            {overallProgress.completed} of {overallProgress.total} Steps Completed
          </div>

          <div
            className="tabular-nums"
            style={{
              fontSize: '1.125rem',
              fontWeight: 600,
              color: '#1B4332',
            }}
          >
            {overallProgress.percent}% Complete · ~${assistanceLabel}+ Path
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={overallProgress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Overall progress: ${overallProgress.percent}%`}
          style={{
            height: '8px',
            width: '100%',
            backgroundColor: '#FFFFFF',
            borderRadius: '9999px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${overallProgress.percent}%`,
              background: 'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)',
              borderRadius: '9999px',
              transition: 'width 420ms cubic-bezier(0.25, 1, 0.5, 1)',
            }}
          />
        </div>
      </section>

      {/* 3. Deadline Health Tracker (Green = On Time, Yellow = Approaching Deadline, Red = Past Due) */}
      <section aria-label="Deadline health tracker">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
          }}
        >
          {computedSteps.map((node) => {
            const copy = getMiniStepCopy(node.step_id);
            const code = getMiniStepCode(node.step_id);
            const isCompleted = node.status === 'completed';
            const health = getStepDeadlineHealth(node.step, isCompleted);

            return (
              <button
                key={node.step_id}
                type="button"
                onClick={() => onJumpToMiniStep(node.step_id)}
                className="apple-inner-white-card"
                style={{
                  width: '100%',
                  minHeight: '52px',
                  padding: '0.9rem 1.15rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  border: '1px solid rgba(0, 0, 0, 0.06)',
                  transition:
                    'background-color 180ms cubic-bezier(0.25, 1, 0.5, 1), transform 180ms cubic-bezier(0.25, 1, 0.5, 1)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      color: '#6E6E73',
                      flexShrink: 0,
                      minWidth: '2.2rem',
                    }}
                  >
                    {code}
                  </span>

                  <span
                    style={{
                      fontSize: '0.96875rem',
                      fontWeight: 500,
                      color: isCompleted ? '#6E6E73' : '#1D1D1F',
                      textDecoration: isCompleted ? 'line-through' : 'none',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {copy.shortTitle}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    flexShrink: 0,
                  }}
                >
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: '0.8125rem',
                      color: '#6E6E73',
                    }}
                  >
                    {health.dueDateShort}
                  </span>

                  <span
                    data-deadline-status={health.status}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      borderRadius: '9999px',
                      padding: '0.24rem 0.7rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: health.pillBg,
                      color: health.pillColor,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: '6.5px',
                        height: '6.5px',
                        borderRadius: '9999px',
                        backgroundColor: health.dotColor,
                      }}
                    />
                    {health.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
