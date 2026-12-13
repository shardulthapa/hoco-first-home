import React, { useEffect, useMemo, useRef, useState } from 'react';
import { calculateStepDates } from '../data/roadmapGraph';
import type { ComputedStepNode } from '../types/dataContract';

export interface LockModalProps {
  lockedStep: ComputedStepNode | null;
  computedSteps: ComputedStepNode[];
  onClose: () => void;
  onJumpToUnlockedStep: (stepId: string) => void;
}

export const LockModal: React.FC<LockModalProps> = ({
  lockedStep,
  computedSteps,
  onClose,
  onJumpToUnlockedStep,
}) => {
  const [inspectHistoryIds, setInspectHistoryIds] = useState<string[]>([]);
  const unlockButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (lockedStep) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setInspectHistoryIds([lockedStep.step_id]);
      window.requestAnimationFrame(() => {
        unlockButtonRef.current?.focus();
      });
    } else {
      setInspectHistoryIds([]);
    }
  }, [lockedStep?.step_id]);

  // Escape key dismissal, Tab focus trapping inside dialog & focus restoration
  const modalCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!lockedStep) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalCardRef.current) {
        const focusables = Array.from(
          modalCardRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) {
          return;
        }
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [lockedStep, onClose]);

  const currentInspectedStep = useMemo(() => {
    if (!lockedStep) {
      return null;
    }
    const activeInspectId =
      inspectHistoryIds[inspectHistoryIds.length - 1] ?? lockedStep.step_id;
    return (
      computedSteps.find((s) => s.step_id === activeInspectId) ?? lockedStep
    );
  }, [lockedStep, inspectHistoryIds, computedSteps]);

  if (!lockedStep || !currentInspectedStep) {
    return null;
  }

  const earliestReady = currentInspectedStep.earliestReadyPrerequisite;
  const remainingCount = currentInspectedStep.unmetPrerequisites.length;
  const totalPrereqs = currentInspectedStep.allPrerequisites.length;

  const handlePrimaryUnlock = () => {
    if (earliestReady) {
      onJumpToUnlockedStep(earliestReady.step_id);
      return;
    }
    const fallbackUnlocked = computedSteps.find((s) => s.status === 'unlocked');
    if (fallbackUnlocked) {
      onJumpToUnlockedStep(fallbackUnlocked.step_id);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="hoco-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-modal-title"
        className="hoco-modal-card"
      >
        {/* Top Eyebrow Pill + Discreet Circular iOS Dismiss Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1.15rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.38rem',
                borderRadius: '9999px',
                padding: '0.3rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                backgroundColor: '#F5F5F7',
                color: '#6E6E73',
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
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>Locked Step</span>
            </span>

            {inspectHistoryIds.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setInspectHistoryIds((prev) =>
                    prev.length > 1 ? prev.slice(0, -1) : prev
                  )
                }
                className="btn-utility-quiet"
              >
                Back
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9999px',
              border: '1px solid rgba(0, 0, 0, 0.04)',
              backgroundColor: '#F5F5F7',
              color: '#6E6E73',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
            <span className="hoco-sr-only">Close</span>
          </button>
        </div>

        {/* Locked Step Headline & Target Date */}
        <h2
          id="lock-modal-title"
          style={{
            fontSize: 'clamp(22px, 2.5vw, 26px)',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.22,
            color: '#1D1D1F',
            margin: 0,
          }}
        >
          {currentInspectedStep.title}
        </h2>

        <div
          className="tabular-nums"
          style={{
            fontSize: '0.875rem',
            fontWeight: 500,
            color: '#6E6E73',
            marginTop: '0.35rem',
            marginBottom: '1.35rem',
          }}
        >
          {currentInspectedStep.targetBadgeLabel}
        </div>

        {/* Section A: Why This Step Is Locked (Apple Soft-Gray Bento Card) */}
        <div
          className="apple-bento-card"
          style={{
            borderRadius: '24px',
            padding: '1.15rem 1.3rem',
            marginBottom: '1.1rem',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.055em',
              color: '#1D1D1F',
              marginBottom: '0.35rem',
            }}
          >
            Why this step is locked
          </div>
          <p
            style={{
              fontSize: '1.02rem',
              color: '#6E6E73',
              lineHeight: 1.52,
              margin: 0,
            }}
          >
            {currentInspectedStep.unlock_instructions}
          </p>
        </div>

        {/* Section B: Clickable Prerequisite Steps (Bento Card + White Inner Rows) */}
        <div
          className="apple-bento-card"
          style={{
            borderRadius: '24px',
            padding: '1.15rem 1.25rem',
            marginBottom: '1.1rem',
          }}
        >
          <div
            className="tabular-nums"
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.055em',
              color: '#6E6E73',
              marginBottom: '0.75rem',
              padding: '0 0.2rem',
            }}
          >
            Complete first to unlock ({remainingCount} of {totalPrereqs} remaining)
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
            }}
          >
            {currentInspectedStep.allPrerequisites.map(({ step: prereq, status }) => {
              const prereqDates = calculateStepDates(prereq);
              const isReady = status === 'unlocked';
              const isDone = status === 'completed';

              const handlePrereqRowClick = () => {
                if (isReady || isDone) {
                  onJumpToUnlockedStep(prereq.step_id);
                } else {
                  setInspectHistoryIds((prev) => [...prev, prereq.step_id]);
                }
              };

              return (
                <div
                  key={prereq.step_id}
                  onClick={handlePrereqRowClick}
                  className="apple-inner-white-card"
                  style={{
                    padding: '0.95rem 1.1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.85rem',
                    cursor: 'pointer',
                    border: isReady
                      ? '1.5px solid #1D1D1F'
                      : isDone
                      ? '1px solid rgba(102, 187, 106, 0.35)'
                      : '1px solid rgba(0, 0, 0, 0.04)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="tabular-nums"
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        marginBottom: '0.2rem',
                        color: isDone
                          ? '#1B4332'
                          : isReady
                          ? '#1D1D1F'
                          : '#6E6E73',
                      }}
                    >
                      {isReady
                        ? `● Ready now · Due ${prereqDates.dueDateShort}`
                        : isDone
                        ? '✓ Completed'
                        : `Locked upstream · Due ${prereqDates.dueDateShort}`}
                    </div>

                    <div
                      style={{
                        fontSize: '0.985rem',
                        fontWeight: isReady ? 600 : 500,
                        lineHeight: 1.38,
                        letterSpacing: '-0.01em',
                        color: isDone ? '#6E6E73' : '#1D1D1F',
                        textDecoration: isDone ? 'line-through' : 'none',
                      }}
                    >
                      {prereq.title}
                    </div>
                  </div>

                  {isReady ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToUnlockedStep(prereq.step_id);
                      }}
                      aria-label={`Jump to ready prerequisite: ${prereq.title}`}
                      className="btn-secondary-clean btn-secondary-active"
                      style={{
                        flexShrink: 0,
                        minHeight: '38px',
                        padding: '0.42rem 0.95rem',
                        fontSize: '0.875rem',
                      }}
                    >
                      {prereq.one_word_action}
                    </button>
                  ) : isDone ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToUnlockedStep(prereq.step_id);
                      }}
                      aria-label={`Review completed prerequisite: ${prereq.title}`}
                      className="btn-done-pill"
                      style={{ flexShrink: 0 }}
                    >
                      Done
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectHistoryIds((prev) => [...prev, prereq.step_id]);
                      }}
                      aria-label={`Inspect upstream locked prerequisite: ${prereq.title}`}
                      className="btn-locked-trigger"
                      style={{ flexShrink: 0 }}
                    >
                      Unlock
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section C: Preparation Paperwork Preview */}
        <div
          className="apple-bento-card"
          style={{
            borderRadius: '24px',
            padding: '1.15rem 1.25rem',
            marginBottom: '1.5rem',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.055em',
              color: '#6E6E73',
              marginBottom: '0.65rem',
              padding: '0 0.2rem',
            }}
          >
            Prepare ahead (once unlocked)
          </div>

          {currentInspectedStep.required_documents.length === 0 ? (
            <p
              style={{
                fontSize: '0.9rem',
                color: '#6E6E73',
                margin: 0,
                padding: '0 0.2rem',
              }}
            >
              No extra documents required once unlocked.
            </p>
          ) : (
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              {currentInspectedStep.required_documents.map((doc, idx) => {
                const isFree =
                  doc.cost_usd === null ||
                  doc.cost_usd === undefined ||
                  doc.cost_usd === 0;
                return (
                  <li
                    key={`${currentInspectedStep.step_id}-prep-${idx}`}
                    className="apple-inner-white-card"
                    style={{
                      padding: '0.75rem 1rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          color: '#1D1D1F',
                        }}
                      >
                        {doc.document_name}
                      </span>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 500,
                          color: '#6E6E73',
                          flexShrink: 0,
                        }}
                      >
                        {isFree ? '$0 · Free' : `$${doc.cost_usd}`}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.825rem',
                        color: '#6E6E73',
                        marginTop: '0.2rem',
                        lineHeight: 1.45,
                      }}
                    >
                      {doc.how_to_get_it}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Single Prominent 3D Soft Light-Green Unlock CTA */}
        <div>
          {earliestReady && (
            <div
              style={{
                fontSize: '0.8125rem',
                color: '#6E6E73',
                textAlign: 'center',
                marginBottom: '0.75rem',
              }}
            >
              Jumps straight to ready step:{' '}
              <strong style={{ fontWeight: 600, color: '#1D1D1F' }}>
                {earliestReady.title}
              </strong>
            </div>
          )}

          <button
            ref={unlockButtonRef}
            type="button"
            onClick={handlePrimaryUnlock}
            className="btn-sage-3d"
            style={{ width: '100%' }}
          >
            <svg
              aria-hidden="true"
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
              <path d="M8 11V7a4 4 0 0 1 7.8-1" />
            </svg>
            <span>Unlock</span>
          </button>
        </div>
      </div>
    </div>
  );
};
