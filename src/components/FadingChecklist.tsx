import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getProgramById } from '../data/roadmapGraph';
import type { ComputedStepNode } from '../types/dataContract';

export interface FadingChecklistProps {
  step: ComputedStepNode;
  checkedMicroSteps: number[];
  onToggleMicroStep: (index: number) => void;
}

const AUTO_FADE_DURATION_MS = 9000;
const FADE_TRANSITION_MS = 800;

type FadeLifecycle = 'visible' | 'fading-out' | 'hidden';

export const FadingChecklist: React.FC<FadingChecklistProps> = ({
  step,
  checkedMicroSteps,
  onToggleMicroStep,
}) => {
  const [lifecycle, setLifecycle] = useState<FadeLifecycle>('visible');
  const [isEntering, setIsEntering] = useState<boolean>(true);
  const [remainingMs, setRemainingMs] = useState<number>(AUTO_FADE_DURATION_MS);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState<boolean>(false);

  const fadeOutTimeoutRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isPaused = isHovered || isFocusedWithin;

  const clearFadeOutTimeout = useCallback(() => {
    if (fadeOutTimeoutRef.current !== null) {
      window.clearTimeout(fadeOutTimeoutRef.current);
      fadeOutTimeoutRef.current = null;
    }
  }, []);

  // Trigger silky 0.8s cubic-bezier(0.25, 1, 0.5, 1) fade-in on step mount
  useEffect(() => {
    clearFadeOutTimeout();
    setLifecycle('visible');
    setIsEntering(true);
    setRemainingMs(AUTO_FADE_DURATION_MS);
    setIsHovered(false);
    setIsFocusedWithin(false);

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
  }, [step.step_id, clearFadeOutTimeout]);

  // 9-second idle auto-fade timer (pauses automatically on hover, focus, or interaction)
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

  // Pure StrictMode-safe transition into 'fading-out' once idle timer reaches 0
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

  // Complete fade-out after 0.8s transition finishes unless user re-engaged
  useEffect(() => {
    if (lifecycle !== 'fading-out') {
      return;
    }
    if (isPaused) {
      clearFadeOutTimeout();
      setLifecycle('visible');
      setRemainingMs(AUTO_FADE_DURATION_MS);
      return;
    }

    fadeOutTimeoutRef.current = window.setTimeout(() => {
      setLifecycle('hidden');
      fadeOutTimeoutRef.current = null;
    }, FADE_TRANSITION_MS);

    return () => {
      clearFadeOutTimeout();
    };
  }, [lifecycle, isPaused, clearFadeOutTimeout]);

  const handleReplay = useCallback(() => {
    clearFadeOutTimeout();
    setRemainingMs(AUTO_FADE_DURATION_MS);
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
    setRemainingMs(AUTO_FADE_DURATION_MS);
  }, [lifecycle, clearFadeOutTimeout]);

  const handleBlurCapture = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = e.relatedTarget as Node | null;
    if (containerRef.current && nextFocused && containerRef.current.contains(nextFocused)) {
      return;
    }
    setIsFocusedWithin(false);
  }, []);

  const supportedProgramNames = useMemo(() => {
    if (step.applies_to_programs.includes('ALL')) {
      return [
        'All HoCo MIHU, HoCo SDLP ($40k), Maryland MMP & Federal Programs',
      ];
    }
    return step.applies_to_programs
      .map((programId) => getProgramById(programId)?.short_name)
      .filter((name): name is string => Boolean(name));
  }, [step.applies_to_programs]);

  const checkedSet = useMemo(() => new Set(checkedMicroSteps), [checkedMicroSteps]);
  const secondsRemaining = Math.max(1, Math.ceil(remainingMs / 1000));

  if (lifecycle === 'hidden') {
    return (
      <div
        className="apple-bento-card"
        style={{
          margin: '2rem 0',
          padding: '2.25rem 1.75rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: '1.1rem',
        }}
      >
        <p
          className="tabular-nums"
          style={{
            fontSize: '0.96875rem',
            lineHeight: 1.5,
            color: '#6E6E73',
            margin: 0,
            maxWidth: '34rem',
          }}
        >
          Step guidance and {step.how_to_complete.length}-item checklist softly hidden for a calm workspace ({checkedSet.size}/{step.how_to_complete.length} checked).
        </p>

        <button
          type="button"
          onClick={handleReplay}
          className="btn-sage-3d"
          style={{ minHeight: '50px', padding: '0.8rem 1.75rem', fontSize: '1rem' }}
        >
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
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span>Replay</span>
        </button>
      </div>
    );
  }

  const isOpacityZero = isEntering || lifecycle === 'fading-out';

  return (
    <div
      ref={containerRef}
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
      className={`fade-checklist-container ${isOpacityZero ? 'fade-checklist-hidden' : ''}`}
      style={{ margin: '1.5rem 0 2.25rem 0' }}
    >
      {/* Effortless 20px–22px Apple Body Guidance Summary */}
      <p
        className="apple-body-muted"
        style={{
          margin: '0 0 1rem 0',
          maxWidth: '64ch',
        }}
      >
        {step.plain_english_summary}
      </p>

      {/* Quiet Supported Programs Strip */}
      {supportedProgramNames.length > 0 && (
        <div
          style={{
            fontSize: '0.875rem',
            fontWeight: 400,
            color: '#6E6E73',
            marginBottom: '1.75rem',
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontWeight: 600, color: '#1D1D1F' }}>Supports: </span>
          {supportedProgramNames.join(' · ')}
        </div>
      )}

      {/* Apple Soft-Gray (#F5F5F7) Bento Card Containing White Inner Step Cards */}
      <div
        className="apple-bento-card"
        style={{
          padding: '1.35rem',
        }}
      >
        {/* Header Bar with Calm Auto-Fade / Paused Indicator */}
        <div
          style={{
            padding: '0.15rem 0.4rem 1rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.65rem',
          }}
        >
          <div
            className="tabular-nums"
            style={{
              fontSize: '0.9375rem',
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: '#1D1D1F',
            }}
          >
            Action Checklist · {checkedSet.size} of {step.how_to_complete.length}
          </div>

          <div
            aria-live="off"
            className="tabular-nums"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.42rem',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: isPaused ? '#1B4332' : '#6E6E73',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '9999px',
                backgroundColor: isPaused ? '#66BB6A' : '#86868B',
                display: 'inline-block',
              }}
            />
            {isPaused
              ? 'Paused while reading'
              : `Fades in ${secondsRemaining}s · Hover to pause`}
          </div>
        </div>

        {/* Crisp Pure-White Inner Step Rows */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {step.how_to_complete.map((micro, idx) => {
            const isChecked = checkedSet.has(idx);
            const checkboxId = `micro-${step.step_id}-${idx}`;

            return (
              <div
                key={checkboxId}
                className="apple-inner-white-card"
                style={{
                  padding: '1.2rem 1.35rem',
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
                      onToggleMicroStep(idx);
                    }}
                    className="hoco-checkbox"
                  />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <label
                      htmlFor={checkboxId}
                      style={{
                        display: 'block',
                        fontSize: 'clamp(18.5px, 1.9vw, 20px)',
                        fontWeight: 400,
                        lineHeight: 1.5,
                        letterSpacing: '-0.01em',
                        cursor: 'pointer',
                        color: isChecked ? '#6E6E73' : '#1D1D1F',
                        textDecoration: isChecked ? 'line-through' : 'none',
                      }}
                    >
                      <span
                        className="tabular-nums"
                        style={{
                          fontWeight: 600,
                          marginRight: '0.45rem',
                          color: isChecked ? '#6E6E73' : '#1D1D1F',
                        }}
                      >
                        {idx + 1}.
                      </span>
                      {micro.instruction}
                    </label>

                    {micro.resource_url && (
                      <div style={{ marginTop: '0.75rem' }}>
                        <a
                          href={micro.resource_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.38rem',
                            borderRadius: '9999px',
                            padding: '0.38rem 0.85rem',
                            backgroundColor: '#F5F5F7',
                            border: '1px solid rgba(0, 0, 0, 0.04)',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            color: '#1D1D1F',
                            textDecoration: 'none',
                          }}
                        >
                          <span>{micro.resource_label ?? micro.resource_url}</span>
                          <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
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

                    {micro.tip && (
                      <div
                        style={{
                          marginTop: '0.85rem',
                          borderRadius: '14px',
                          backgroundColor: '#F5F5F7',
                          padding: '0.75rem 1rem',
                          fontSize: '0.9375rem',
                          color: '#6E6E73',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong style={{ fontWeight: 600, color: '#1D1D1F' }}>Tip: </strong>
                        {micro.tip}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
