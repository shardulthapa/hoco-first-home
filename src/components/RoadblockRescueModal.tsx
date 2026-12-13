import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  VERIFIED_PORTAL_DIRECTORY,
  getCoachBlueprintForStep,
} from '../data/coachGuidance';
import type { ComputedStepNode, Step } from '../types/dataContract';

export type RescuePathId = 'paperwork' | 'waiting' | 'microstep';

export interface RescueCompletionPayload {
  kind: RescuePathId;
  resolvedFromStep: Step;
  pivotedToParallelStep: Step | null;
  wasLoggedAsWaiting?: boolean;
}

export interface RoadblockRescueModalProps {
  isOpen: boolean;
  step: ComputedStepNode;
  isWaitingOnPartner: boolean;
  parallelMomentumStep: Step | null;
  onSetWaitingOnPartner: (stepId: string, waiting: boolean) => void;
  onCompleteRescue: (payload: RescueCompletionPayload) => void;
  onClose: () => void;
}

const FIVE_MINUTES_SECONDS = 300;

export const RoadblockRescueModal: React.FC<RoadblockRescueModalProps> = ({
  isOpen,
  step,
  isWaitingOnPartner,
  parallelMomentumStep,
  onSetWaitingOnPartner,
  onCompleteRescue,
  onClose,
}) => {
  const [selectedPath, setSelectedPath] = useState<RescuePathId | null>(null);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(FIVE_MINUTES_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  const modalCardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const blueprint = useMemo(
    () => getCoachBlueprintForStep(step.step_id),
    [step.step_id]
  );

  const orderedPortals = useMemo(() => {
    const primarySet = new Set(blueprint.primaryPortalIds);
    const primary = VERIFIED_PORTAL_DIRECTORY.filter((p) =>
      primarySet.has(p.id)
    );
    const secondary = VERIFIED_PORTAL_DIRECTORY.filter(
      (p) => !primarySet.has(p.id)
    );
    return { primary, secondary, primarySet };
  }, [blueprint.primaryPortalIds]);

  // Reset modal sub-state cleanly whenever opened or step changes
  useEffect(() => {
    if (!isOpen) {
      setSelectedPath(null);
      setCopiedScript(false);
      setIsTimerRunning(false);
      setTimerSeconds(FIVE_MINUTES_SECONDS);
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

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
        if (!modalCardRef.current.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }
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
  }, [isOpen, step.step_id, onClose]);

  // Keep keyboard focus anchored inside the dialog whenever selectedPath transitions
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    window.requestAnimationFrame(() => {
      if (
        modalCardRef.current &&
        !modalCardRef.current.contains(document.activeElement)
      ) {
        closeBtnRef.current?.focus();
      }
    });
  }, [isOpen, selectedPath]);

  // 5-Minute Tiny-Habit Focus Timer Tick (Pure StrictMode state updater)
  useEffect(() => {
    if (!isOpen || selectedPath !== 'microstep' || !isTimerRunning) {
      return;
    }
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, selectedPath, isTimerRunning]);

  useEffect(() => {
    if (isTimerRunning && timerSeconds === 0) {
      setIsTimerRunning(false);
    }
  }, [isTimerRunning, timerSeconds]);

  if (!isOpen) {
    return null;
  }

  const isStepCompleted = step.status === 'completed';

  const handleCopyFollowUp = async () => {
    const fullCopy = `Subject: ${blueprint.followUpSubject}\n\n${blueprint.followUpScript}`;
    try {
      await navigator.clipboard.writeText(fullCopy);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2600);
    } catch {
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2600);
    }
  };

  const minutesPart = Math.floor(timerSeconds / 60);
  const secondsPart = timerSeconds % 60;
  const formattedTimer = `${minutesPart < 10 ? `0${minutesPart}` : minutesPart}:${
    secondsPart < 10 ? `0${secondsPart}` : secondsPart
  }`;
  const timerProgressPercent =
    ((FIVE_MINUTES_SECONDS - timerSeconds) / FIVE_MINUTES_SECONDS) * 100;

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
        aria-labelledby="rescue-modal-title"
        className="hoco-modal-card"
        style={{ maxWidth: '38rem' }}
      >
        {/* Top Row: Coach Eyebrow + Optional Back Pill + Circular iOS Dismiss Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              minWidth: 0,
            }}
          >
            {selectedPath !== null && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPath(null);
                  setIsTimerRunning(false);
                }}
                className="btn-utility-quiet"
                style={{ minHeight: '30px', padding: '0.3rem 0.75rem' }}
              >
                Back
              </button>
            )}

            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#1B4332',
                backgroundColor: 'rgba(165, 214, 167, 0.28)',
                padding: '0.26rem 0.72rem',
                borderRadius: '9999px',
              }}
            >
              Service-Provider Coach
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '32px',
              height: '32px',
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
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step Context Title */}
        <h2
          id="rescue-modal-title"
          style={{
            fontSize: 'clamp(22px, 2.5vw, 26px)',
            fontWeight: 600,
            letterSpacing: '-0.022em',
            lineHeight: 1.24,
            color: '#1D1D1F',
            margin: '0 0 0.4rem 0',
          }}
        >
          {selectedPath === null
            ? 'What’s holding up this step right now?'
            : selectedPath === 'paperwork'
            ? 'Direct Portals, Forms & Paperwork Rescue'
            : selectedPath === 'waiting'
            ? 'Follow-Up Script & Parallel Momentum Pivot'
            : 'Your Single 5-Minute Micro-Step'}
        </h2>

        <p
          style={{
            fontSize: '0.9375rem',
            lineHeight: 1.48,
            color: '#6E6E73',
            margin: '0 0 1.35rem 0',
          }}
        >
          Current task: <strong style={{ color: '#1D1D1F' }}>{step.title}</strong>
        </p>

        {/* ====================================================================
            ROOT MENU: 3 INSTANT RESCUE PATHS
            ==================================================================== */}
        {selectedPath === null && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.8rem',
            }}
          >
            {/* Path 1 */}
            <button
              type="button"
              onClick={() => setSelectedPath('paperwork')}
              className="apple-bento-card"
              style={{
                width: '100%',
                padding: '1.2rem 1.3rem',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '1.0625rem',
                    fontWeight: 600,
                    letterSpacing: '-0.012em',
                    color: '#1D1D1F',
                    marginBottom: '0.25rem',
                  }}
                >
                  “I don’t have the paperwork / don’t know where to apply”
                </div>
                <div
                  style={{
                    fontSize: '0.875rem',
                    lineHeight: 1.45,
                    color: '#6E6E73',
                  }}
                >
                  Exact Howard County MIHU &amp; SDLP portals, Maryland MMP links,
                  IRS transcript substitutes, and email contacts.
                </div>
              </div>
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6E6E73"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0 }}
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>

            {/* Path 2 */}
            <button
              type="button"
              onClick={() => setSelectedPath('waiting')}
              className="apple-bento-card"
              style={{
                width: '100%',
                padding: '1.2rem 1.3rem',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '0.45rem',
                    fontSize: '1.0625rem',
                    fontWeight: 600,
                    letterSpacing: '-0.012em',
                    color: '#1D1D1F',
                    marginBottom: '0.25rem',
                  }}
                >
                  <span>
                    “I’m waiting on a lender, counselor, or county office”
                  </span>
                  {isWaitingOnPartner && (
                    <span
                      style={{
                        fontSize: '0.71875rem',
                        fontWeight: 600,
                        padding: '0.14rem 0.55rem',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#1D1D1F',
                        border: '1px solid rgba(0, 0, 0, 0.08)',
                      }}
                    >
                      Waiting Logged
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: '0.875rem',
                    lineHeight: 1.45,
                    color: '#6E6E73',
                  }}
                >
                  Copy a ready-to-send follow-up script, flag this step on your
                  swimlane, and jump to an unlocked parallel task today.
                </div>
              </div>
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6E6E73"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0 }}
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>

            {/* Path 3 */}
            <button
              type="button"
              onClick={() => {
                setSelectedPath('microstep');
                setTimerSeconds(FIVE_MINUTES_SECONDS);
                setIsTimerRunning(true);
              }}
              className="apple-bento-card"
              style={{
                width: '100%',
                padding: '1.2rem 1.3rem',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '1.0625rem',
                    fontWeight: 600,
                    letterSpacing: '-0.012em',
                    color: '#1D1D1F',
                    marginBottom: '0.25rem',
                  }}
                >
                  “I feel overwhelmed — give me one 5-minute micro-step”
                </div>
                <div
                  style={{
                    fontSize: '0.875rem',
                    lineHeight: 1.45,
                    color: '#6E6E73',
                  }}
                >
                  Shrinks this step into one effortless 5-minute tiny habit with a
                  calm focus timer.
                </div>
              </div>
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6E6E73"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ flexShrink: 0 }}
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        )}

        {/* ====================================================================
            PATH 1: PAPERWORK & OFFICIAL PORTALS RESCUE
            ==================================================================== */}
        {selectedPath === 'paperwork' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {/* Step-Specific Missing Document Fixes */}
            <div
              className="apple-bento-card"
              style={{ padding: '1.15rem 1.25rem' }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                  marginBottom: '0.65rem',
                }}
              >
                Fast Paperwork Workarounds for This Step
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                {blueprint.missingDocSolutions.map((sol, idx) => (
                  <div
                    key={idx}
                    className="apple-inner-white-card"
                    style={{ padding: '0.95rem 1.05rem' }}
                  >
                    <div
                      style={{
                        fontSize: '0.9375rem',
                        fontWeight: 600,
                        color: '#1D1D1F',
                        marginBottom: '0.25rem',
                      }}
                    >
                      {sol.missingItem}
                    </div>
                    <div
                      style={{
                        fontSize: '0.875rem',
                        lineHeight: 1.48,
                        color: '#6E6E73',
                      }}
                    >
                      {sol.exactFix}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Howard County, Maryland MMP & Federal Portals Directory */}
            <div
              className="apple-bento-card"
              style={{ padding: '1.15rem 1.25rem' }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                  marginBottom: '0.65rem',
                }}
              >
                Verified Official Portals, Forms &amp; Contacts
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem',
                }}
              >
                {[...orderedPortals.primary, ...orderedPortals.secondary].map(
                  (portal) => {
                    const isPrimaryForStep = orderedPortals.primarySet.has(
                      portal.id
                    );

                    return (
                      <div
                        key={portal.id}
                        className="apple-inner-white-card"
                        style={{
                          padding: '1rem 1.1rem',
                          border: isPrimaryForStep
                            ? '1px solid rgba(102, 187, 106, 0.38)'
                            : undefined,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.4rem',
                            marginBottom: '0.25rem',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '0.95rem',
                              fontWeight: 600,
                              color: '#1D1D1F',
                            }}
                          >
                            {portal.title}
                          </span>

                          {isPrimaryForStep && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 600,
                                padding: '0.14rem 0.55rem',
                                borderRadius: '9999px',
                                backgroundColor: 'rgba(165, 214, 167, 0.28)',
                                color: '#1B4332',
                              }}
                            >
                              Best Match
                            </span>
                          )}
                        </div>

                        <p
                          style={{
                            fontSize: '0.84375rem',
                            lineHeight: 1.48,
                            color: '#6E6E73',
                            margin: '0 0 0.55rem 0',
                          }}
                        >
                          {portal.highlightRule}
                        </p>

                        {(portal.contactEmail || portal.contactPhone) && (
                          <div
                            className="tabular-nums"
                            style={{
                              fontSize: '0.8125rem',
                              color: '#1D1D1F',
                              marginBottom: '0.5rem',
                            }}
                          >
                            {portal.contactEmail && (
                              <span>
                                Email:{' '}
                                <a
                                  href={`mailto:${portal.contactEmail}`}
                                  style={{
                                    color: '#1B4332',
                                    fontWeight: 600,
                                    textDecoration: 'none',
                                  }}
                                >
                                  {portal.contactEmail}
                                </a>
                              </span>
                            )}
                            {portal.contactEmail && portal.contactPhone
                              ? ' · '
                              : ''}
                            {portal.contactPhone && (
                              <span>Phone: {portal.contactPhone}</span>
                            )}
                          </div>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '0.5rem',
                          }}
                        >
                          {portal.links.map((lnk) => (
                            <a
                              key={lnk.url}
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                fontSize: '0.8125rem',
                                fontWeight: 600,
                                color: '#1B4332',
                                backgroundColor: '#F5F5F7',
                                padding: '0.36rem 0.75rem',
                                borderRadius: '9999px',
                                textDecoration: 'none',
                              }}
                            >
                              <span>{lnk.label}</span>
                              <svg
                                aria-hidden="true"
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M7 17L17 7" />
                                <path d="M7 7h10v10" />
                              </svg>
                            </a>
                          ))}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onCompleteRescue({
                  kind: 'paperwork',
                  resolvedFromStep: step.step,
                  pivotedToParallelStep: null,
                })
              }
              className="btn-sage-3d"
              style={{ width: '100%' }}
            >
              Done
            </button>
          </div>
        )}

        {/* ====================================================================
            PATH 2: WAITING ON LENDER / COUNSELOR / COUNTY + PARALLEL TASK PIVOT
            ==================================================================== */}
        {selectedPath === 'waiting' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            {/* Copy-Pasteable Follow-Up Email / Phone Script */}
            <div
              className="apple-bento-card"
              style={{ padding: '1.15rem 1.25rem' }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.55rem',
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
                    Follow-Up Script · {blueprint.partnerRoleLabel}
                  </div>
                  <div
                    style={{
                      fontSize: '0.8125rem',
                      color: '#6E6E73',
                      marginTop: '0.15rem',
                    }}
                  >
                    {blueprint.partnerContactHint}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleCopyFollowUp();
                  }}
                  className="btn-secondary-clean"
                  style={{
                    backgroundColor: '#FFFFFF',
                    minHeight: '36px',
                    padding: '0.4rem 0.95rem',
                    fontSize: '0.84375rem',
                  }}
                >
                  {copiedScript ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div
                className="apple-inner-white-card"
                style={{
                  padding: '1rem 1.1rem',
                  fontSize: '0.875rem',
                  lineHeight: 1.55,
                  color: '#1D1D1F',
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    marginBottom: '0.45rem',
                    paddingBottom: '0.45rem',
                    borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
                  }}
                >
                  Subject: {blueprint.followUpSubject}
                </div>
                <div>{blueprint.followUpScript}</div>
              </div>
            </div>

            {/* Swimlane Status Toggle + Parallel Unlocked Task Recommendation */}
            <div
              className="apple-bento-card"
              style={{ padding: '1.15rem 1.25rem' }}
            >
              {!isStepCompleted && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                    marginBottom: parallelMomentumStep ? '0.85rem' : 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '0.9375rem',
                        fontWeight: 600,
                        color: '#1D1D1F',
                      }}
                    >
                      Swimlane Status: Waiting on External Partner
                    </div>
                    <div
                      style={{
                        fontSize: '0.8125rem',
                        color: '#6E6E73',
                        marginTop: '0.15rem',
                      }}
                    >
                      {isWaitingOnPartner
                        ? 'Currently badged on your Swimlane Roadmap (auto-clears when marked Done).'
                        : 'Logs a "Waiting on External Partner" badge on this node so you never lose track.'}
                    </div>
                  </div>

                  {isWaitingOnPartner && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetWaitingOnPartner(step.step_id, false);
                        window.requestAnimationFrame(() => {
                          closeBtnRef.current?.focus();
                        });
                      }}
                      className="btn-utility-quiet"
                      style={{ backgroundColor: '#FFFFFF' }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}

              {parallelMomentumStep ? (
                <div
                  className="apple-inner-white-card"
                  style={{
                    padding: '1rem 1.1rem',
                    border: '1px solid rgba(102, 187, 106, 0.36)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.725rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.055em',
                      color: '#1B4332',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Keep Momentum Today · Parallel Unlocked Task Ready
                  </div>
                  <div
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: '#1D1D1F',
                      marginBottom: '0.2rem',
                    }}
                  >
                    {parallelMomentumStep.title}
                  </div>
                  <div
                    style={{
                      fontSize: '0.84375rem',
                      lineHeight: 1.45,
                      color: '#6E6E73',
                    }}
                  >
                    {parallelMomentumStep.plain_english_summary}
                  </div>
                </div>
              ) : isStepCompleted ? (
                <div
                  style={{
                    fontSize: '0.875rem',
                    color: '#6E6E73',
                  }}
                >
                  This step is already marked Completed — copy the follow-up
                  script above anytime if you need an extra confirmation from{' '}
                  {blueprint.partnerRoleLabel}.
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isStepCompleted) {
                  onSetWaitingOnPartner(step.step_id, true);
                }
                onCompleteRescue({
                  kind: 'waiting',
                  resolvedFromStep: step.step,
                  pivotedToParallelStep: parallelMomentumStep,
                  wasLoggedAsWaiting: !isStepCompleted,
                });
              }}
              className="btn-sage-3d"
              style={{ width: '100%' }}
            >
              {parallelMomentumStep ? 'Switch' : 'Done'}
            </button>
          </div>
        )}

        {/* ====================================================================
            PATH 3: 5-MINUTE TINY-HABIT MICRO-STEP & CALM FOCUS TIMER
            ==================================================================== */}
        {selectedPath === 'microstep' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.1rem',
            }}
          >
            <div
              className="apple-bento-card"
              style={{
                padding: '1.5rem 1.4rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#1B4332',
                  marginBottom: '0.45rem',
                }}
              >
                Tiny-Habit Reset · {blueprint.fiveMinuteHeadline}
              </div>

              <p
                style={{
                  fontSize: 'clamp(19px, 2.2vw, 22px)',
                  fontWeight: 500,
                  lineHeight: 1.48,
                  letterSpacing: '-0.012em',
                  color: '#1D1D1F',
                  margin: '0 auto 1.35rem',
                  maxWidth: '32rem',
                }}
              >
                {blueprint.fiveMinuteAction}
              </p>

              {/* 5-Minute Focus Timer Card */}
              <div
                className="apple-inner-white-card"
                style={{
                  padding: '1.15rem 1.25rem',
                  maxWidth: '22rem',
                  margin: '0 auto',
                }}
              >
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '2.35rem',
                    fontWeight: 600,
                    letterSpacing: '-0.03em',
                    color: '#1D1D1F',
                    lineHeight: 1.1,
                    marginBottom: '0.65rem',
                  }}
                >
                  {formattedTimer}
                </div>

                <div
                  style={{
                    height: '5px',
                    width: '100%',
                    backgroundColor: '#F5F5F7',
                    borderRadius: '9999px',
                    overflow: 'hidden',
                    marginBottom: '0.85rem',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${timerProgressPercent}%`,
                      background:
                        'linear-gradient(90deg, #81C784 0%, #66BB6A 100%)',
                      transition: 'width 400ms linear',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.55rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isTimerRunning && timerSeconds === 0) {
                        setTimerSeconds(FIVE_MINUTES_SECONDS);
                        setIsTimerRunning(true);
                      } else {
                        setIsTimerRunning((r) => !r);
                      }
                    }}
                    className="btn-secondary-clean"
                    style={{ minHeight: '36px', padding: '0.4rem 1rem' }}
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
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onCompleteRescue({
                  kind: 'microstep',
                  resolvedFromStep: step.step,
                  pivotedToParallelStep: null,
                })
              }
              className="btn-sage-3d"
              style={{ width: '100%' }}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
