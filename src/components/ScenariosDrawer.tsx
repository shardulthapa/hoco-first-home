import React, { useEffect, useRef, useState } from 'react';
import { HOUSEHOLD_DEFAULTS, META } from '../data/roadmapGraph';
import type {
  ApplicantMode,
  ApplicantModeComparisonResult,
  HouseholdInputs,
  ProgramEvaluationResult,
} from '../types/dataContract';

export interface ScenariosDrawerProps {
  isOpen: boolean;
  householdInputs: HouseholdInputs;
  comparison: ApplicantModeComparisonResult;
  isCreditBoosterActive: boolean;
  onToggleUnder620: (enabled: boolean) => void;
  onLaunchBooster: () => void;
  onUpdateInputs: (patch: Partial<HouseholdInputs>) => void;
  onScaleHouseholdIncome: (targetTotalIncomeUsd: number) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

const MODE_SEGMENT_ITEMS: ReadonlyArray<{
  mode: ApplicantMode;
  buttonWord: 'Joint' | 'Primary' | 'Secondary';
  descriptiveTitle: string;
}> = [
  {
    mode: 'joint_both_adults',
    buttonWord: 'Joint',
    descriptiveTitle: 'Joint Application (Both Adults on Mortgage)',
  },
  {
    mode: 'single_adult_1',
    buttonWord: 'Primary',
    descriptiveTitle: 'Single Applicant (Adult 1 Only on Mortgage)',
  },
  {
    mode: 'single_adult_2',
    buttonWord: 'Secondary',
    descriptiveTitle: 'Single Applicant (Adult 2 Only on Mortgage)',
  },
];

function formatProgramBenefitDisplay(ev: ProgramEvaluationResult): string {
  const { program } = ev;
  if (program.benefit_type === 'reduced_purchase_price_unit') {
    return `$${(program.benefit_range.min_usd / 1000).toFixed(0)}k–$${(
      program.benefit_range.max_usd / 1000
    ).toFixed(0)}k Price Discount`;
  }
  if (
    program.benefit_type === 'below_market_mortgage' &&
    program.benefit_range.max_usd === 0
  ) {
    return 'Below-Market 1st Mortgage';
  }
  if (ev.isEligible && ev.estimatedBenefitMaxUsd > 0) {
    if (ev.estimatedBenefitMinUsd === ev.estimatedBenefitMaxUsd) {
      return `$${ev.estimatedBenefitMaxUsd.toLocaleString()}${
        program.benefit_type === 'grant' ? ' Free Grant' : ''
      }`;
    }
    return `Up to $${ev.estimatedBenefitMaxUsd.toLocaleString()}`;
  }
  if (program.benefit_range.max_usd > 0) {
    return `Up to $${program.benefit_range.max_usd.toLocaleString()}`;
  }
  return '1st Mortgage';
}

export const ScenariosDrawer: React.FC<ScenariosDrawerProps> = ({
  isOpen,
  householdInputs,
  comparison,
  isCreditBoosterActive,
  onToggleUnder620,
  onLaunchBooster,
  onUpdateInputs,
  onScaleHouseholdIncome,
  onResetDefaults,
  onClose,
}) => {
  const [isFineTuningOpen, setIsFineTuningOpen] = useState<boolean>(false);
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerPanelRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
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
      if (e.key === 'Tab' && drawerPanelRef.current) {
        const focusables = Array.from(
          drawerPanelRef.current.querySelectorAll<HTMLElement>(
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
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const activeMode = householdInputs.applicantMode;
  const activeScenario = comparison.byMode[activeMode];
  const sliderMin = HOUSEHOLD_DEFAULTS.income_range_min_usd;
  const sliderMax = HOUSEHOLD_DEFAULTS.income_range_max_usd;
  const sliderStep = HOUSEHOLD_DEFAULTS.income_slider_step_usd ?? 1000;

  const clampedSliderValue = Math.max(
    sliderMin,
    Math.min(
      sliderMax,
      Math.round(activeScenario.totalHouseholdIncomeUsd / 1000) * 1000
    )
  );

  const activeSegmentIndex = Math.max(
    0,
    MODE_SEGMENT_ITEMS.findIndex((item) => item.mode === activeMode)
  );
  const activeModeMeta =
    MODE_SEGMENT_ITEMS[activeSegmentIndex] ?? MODE_SEGMENT_ITEMS[0]!;

  return (
    <div
      className="hoco-drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        ref={drawerPanelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scenarios-drawer-title"
        className="hoco-drawer-panel"
      >
        {/* Sticky Frosted-Glass Header */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 20,
            background: 'rgba(255, 255, 255, 0.82)',
            backdropFilter: 'saturate(180%) blur(20px)',
            WebkitBackdropFilter: 'saturate(180%) blur(20px)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
            padding: '1.25rem 1.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#6E6E73',
              }}
            >
              Family of 4 · Howard County, MD
            </div>
            <h2
              id="scenarios-drawer-title"
              style={{
                fontSize: '1.5rem',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: '#1D1D1F',
                margin: '0.15rem 0 0 0',
              }}
            >
              What-If Scenarios
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '44px',
              height: '44px',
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

        {/* Scrollable Bento Body */}
        <div
          style={{
            padding: '1.5rem 1.75rem 2rem',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          {/* 1. iOS Segmented Sliding Pill Switcher */}
          <section aria-label="Applicant mode toggle">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.55rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#6E6E73',
                }}
              >
                Applicant Mode
              </span>
              {comparison.recommendedMode === activeMode && (
                <span
                  style={{
                    borderRadius: '9999px',
                    padding: '0.18rem 0.7rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    backgroundColor: 'rgba(165, 214, 167, 0.26)',
                    color: '#1B4332',
                    border: '1px solid rgba(102, 187, 106, 0.32)',
                  }}
                >
                  Recommended
                </span>
              )}
            </div>

            <div className="apple-segmented-control" role="group" aria-label="Borrower structure">
              <div
                aria-hidden="true"
                className="apple-segmented-pill-indicator"
                style={{
                  transform: `translateX(${activeSegmentIndex * 100}%)`,
                }}
              />
              {MODE_SEGMENT_ITEMS.map(({ mode, buttonWord, descriptiveTitle }) => {
                const isSelected = activeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={descriptiveTitle}
                    onClick={() => onUpdateInputs({ applicantMode: mode })}
                    className={`apple-segmented-btn ${
                      isSelected ? 'apple-segmented-btn-active' : ''
                    }`}
                  >
                    {buttonWord}
                  </button>
                );
              })}
            </div>

            <div
              className="tabular-nums"
              style={{
                marginTop: '0.6rem',
                fontSize: '0.825rem',
                color: '#6E6E73',
                lineHeight: 1.45,
              }}
            >
              <strong style={{ fontWeight: 600, color: '#1D1D1F' }}>
                {activeModeMeta.descriptiveTitle}
              </strong>{' '}
              · Primary = Adult 1 ($
              {householdInputs.adult1IncomeUsd.toLocaleString()} ·{' '}
              {householdInputs.adult1MiddleFico} FICO) · Secondary = Adult 2 ($
              {householdInputs.adult2IncomeUsd.toLocaleString()} ·{' '}
              {householdInputs.adult2MiddleFico} FICO)
            </div>
          </section>

          {/* 2. $90,000 – $100,000 Household Income Slider & Fine-Tuning Bento Card */}
          <section
            aria-label="Household income and credit controls"
            className="apple-bento-card"
            style={{
              padding: '1.3rem 1.4rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: '0.65rem',
                marginBottom: '0.6rem',
              }}
            >
              <div>
                <label
                  htmlFor="household-income-slider"
                  style={{
                    display: 'block',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.055em',
                    color: '#6E6E73',
                  }}
                >
                  4-Person Household Gross Income ($90k–$100k)
                </label>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: '1.875rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: '#1D1D1F',
                    marginTop: '0.15rem',
                  }}
                >
                  ${activeScenario.totalHouseholdIncomeUsd.toLocaleString()}{' '}
                  <span
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 400,
                      color: '#6E6E73',
                    }}
                  >
                    / yr
                  </span>
                </div>
              </div>

              <span
                className="tabular-nums"
                style={{
                  borderRadius: '9999px',
                  padding: '0.28rem 0.8rem',
                  fontSize: '0.785rem',
                  fontWeight: 500,
                  backgroundColor: '#FFFFFF',
                  color: '#6E6E73',
                  border: '1px solid rgba(0, 0, 0, 0.04)',
                }}
              >
                ~{activeScenario.hudAmiPercent}% HUD AMI ($
                {(META.hud_4_person_ami_usd ?? 134000).toLocaleString()})
              </span>
            </div>

            <input
              id="household-income-slider"
              type="range"
              min={sliderMin}
              max={sliderMax}
              step={sliderStep}
              value={clampedSliderValue}
              onChange={(e) => onScaleHouseholdIncome(Number(e.target.value))}
              className="hoco-slider"
              style={{ margin: '0.5rem 0' }}
            />

            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.775rem',
                color: '#6E6E73',
              }}
            >
              <span>${sliderMin.toLocaleString()}</span>
              <span>$95,000</span>
              <span>${sliderMax.toLocaleString()}</span>
            </div>

            {/* Quick "< 620 Credit Score" Toggle Strip inside What-If */}
            <div
              className="apple-inner-white-card"
              style={{
                marginTop: '1rem',
                padding: '0.85rem 1rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <label
                htmlFor="what-if-under-620-toggle"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  cursor: 'pointer',
                  flex: 1,
                  minWidth: '200px',
                }}
              >
                <input
                  id="what-if-under-620-toggle"
                  type="checkbox"
                  checked={isCreditBoosterActive}
                  onChange={(e) => onToggleUnder620(e.target.checked)}
                  className="hoco-checkbox"
                  style={{ marginTop: 0 }}
                />
                <span
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#1D1D1F',
                  }}
                >
                  My credit score is under 620
                </span>
              </label>

              <button
                type="button"
                onClick={onLaunchBooster}
                className="btn-sage-3d"
                style={{
                  minHeight: '44px',
                  padding: '0.5rem 1.05rem',
                  fontSize: '0.875rem',
                }}
              >
                Boost
              </button>
            </div>

            {/* Expandable Fine-Tuning Controls */}
            <div
              style={{
                marginTop: '1.1rem',
                paddingTop: '0.95rem',
                borderTop: '1px solid rgba(0, 0, 0, 0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <span style={{ fontSize: '0.85rem', color: '#6E6E73' }}>
                Fine-tune Adult 1 / Adult 2 income split, FICO 2/4/5 scores, debts &amp; student loans
              </span>

              <button
                type="button"
                aria-expanded={isFineTuningOpen}
                onClick={() => setIsFineTuningOpen((open) => !open)}
                className="btn-utility-quiet"
                style={{ backgroundColor: '#FFFFFF', flexShrink: 0 }}
              >
                Customize
              </button>
            </div>

            {isFineTuningOpen && (
              <div
                className="apple-inner-white-card"
                style={{
                  marginTop: '1rem',
                  padding: '1.15rem',
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '1rem',
                  }}
                >
                  {/* Adult 1 Income */}
                  <div>
                    <label
                      htmlFor="a1-income"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 1 Income</span>
                      <span>${householdInputs.adult1IncomeUsd.toLocaleString()}</span>
                    </label>
                    <input
                      id="a1-income"
                      type="range"
                      min={0}
                      max={130000}
                      step={1000}
                      value={householdInputs.adult1IncomeUsd}
                      onChange={(e) =>
                        onUpdateInputs({ adult1IncomeUsd: Number(e.target.value) })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 2 Income */}
                  <div>
                    <label
                      htmlFor="a2-income"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 2 Income</span>
                      <span>${householdInputs.adult2IncomeUsd.toLocaleString()}</span>
                    </label>
                    <input
                      id="a2-income"
                      type="range"
                      min={0}
                      max={130000}
                      step={1000}
                      value={householdInputs.adult2IncomeUsd}
                      onChange={(e) =>
                        onUpdateInputs({ adult2IncomeUsd: Number(e.target.value) })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 1 FICO */}
                  <div>
                    <label
                      htmlFor="a1-fico"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 1 Middle FICO</span>
                      <span>{householdInputs.adult1MiddleFico}</span>
                    </label>
                    <input
                      id="a1-fico"
                      type="range"
                      min={540}
                      max={820}
                      step={5}
                      value={householdInputs.adult1MiddleFico}
                      onChange={(e) =>
                        onUpdateInputs({ adult1MiddleFico: Number(e.target.value) })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 2 FICO */}
                  <div>
                    <label
                      htmlFor="a2-fico"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 2 Middle FICO</span>
                      <span>{householdInputs.adult2MiddleFico}</span>
                    </label>
                    <input
                      id="a2-fico"
                      type="range"
                      min={540}
                      max={820}
                      step={5}
                      value={householdInputs.adult2MiddleFico}
                      onChange={(e) =>
                        onUpdateInputs({ adult2MiddleFico: Number(e.target.value) })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 1 Monthly Debt */}
                  <div>
                    <label
                      htmlFor="a1-debt"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 1 Monthly Debts</span>
                      <span>${householdInputs.adult1MonthlyDebtUsd.toLocaleString()}/mo</span>
                    </label>
                    <input
                      id="a1-debt"
                      type="range"
                      min={0}
                      max={2500}
                      step={25}
                      value={householdInputs.adult1MonthlyDebtUsd}
                      onChange={(e) =>
                        onUpdateInputs({
                          adult1MonthlyDebtUsd: Number(e.target.value),
                        })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 2 Monthly Debt */}
                  <div>
                    <label
                      htmlFor="a2-debt"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 2 Monthly Debts</span>
                      <span>${householdInputs.adult2MonthlyDebtUsd.toLocaleString()}/mo</span>
                    </label>
                    <input
                      id="a2-debt"
                      type="range"
                      min={0}
                      max={2500}
                      step={25}
                      value={householdInputs.adult2MonthlyDebtUsd}
                      onChange={(e) =>
                        onUpdateInputs({
                          adult2MonthlyDebtUsd: Number(e.target.value),
                        })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 1 Student Loan */}
                  <div>
                    <label
                      htmlFor="a1-student"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 1 Student Debt</span>
                      <span>${householdInputs.adult1StudentLoanUsd.toLocaleString()}</span>
                    </label>
                    <input
                      id="a1-student"
                      type="range"
                      min={0}
                      max={60000}
                      step={1000}
                      value={householdInputs.adult1StudentLoanUsd}
                      onChange={(e) =>
                        onUpdateInputs({
                          adult1StudentLoanUsd: Number(e.target.value),
                        })
                      }
                      className="hoco-slider"
                    />
                  </div>

                  {/* Adult 2 Student Loan */}
                  <div>
                    <label
                      htmlFor="a2-student"
                      className="tabular-nums"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                        fontWeight: 500,
                        color: '#1D1D1F',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span>Adult 2 Student Debt</span>
                      <span>${householdInputs.adult2StudentLoanUsd.toLocaleString()}</span>
                    </label>
                    <input
                      id="a2-student"
                      type="range"
                      min={0}
                      max={60000}
                      step={1000}
                      value={householdInputs.adult2StudentLoanUsd}
                      onChange={(e) =>
                        onUpdateInputs({
                          adult2StudentLoanUsd: Number(e.target.value),
                        })
                      }
                      className="hoco-slider"
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    marginTop: '1rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid rgba(0, 0, 0, 0.05)',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#6E6E73' }}>
                    Floors: 620+ MIHU, HoCo SDLP &amp; HomeReady · 640+ Maryland MMP · 720+ SmartBuy
                  </span>
                  <button
                    type="button"
                    onClick={onResetDefaults}
                    className="btn-utility-quiet"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Encouraging < 620 Credit Booster Callout Card when Score < 620 */}
          {isCreditBoosterActive && (
            <section
              aria-label="Under 620 Credit Score Booster prompt"
              className="apple-bento-card"
              style={{
                padding: '1.25rem 1.4rem',
                border: '1px solid rgba(102, 187, 106, 0.34)',
                backgroundColor: 'rgba(165, 214, 167, 0.16)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ flex: 1, minWidth: '230px' }}>
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.055em',
                    color: '#1B4332',
                    marginBottom: '0.25rem',
                  }}
                >
                  Credit Booster Active · 5 to 30 Day Plan
                </div>
                <p
                  style={{
                    fontSize: '0.96875rem',
                    color: '#1D1D1F',
                    lineHeight: 1.5,
                    margin: 0,
                  }}
                >
                  You’re close — most Howard County &amp; Maryland programs unlock
                  at 620–640+. Open the guided 5-step FICO 2/4/5 booster plan (or
                  test switching to Single Applicant above if one spouse is already
                  640+).
                </p>
              </div>

              <button
                type="button"
                onClick={onLaunchBooster}
                className="btn-sage-3d"
                style={{
                  minHeight: '46px',
                  padding: '0.7rem 1.45rem',
                  fontSize: '0.96875rem',
                }}
              >
                Boost
              </button>
            </section>
          )}

          {/* 3. Plain-English Verdict Bento Card */}
          <section
            aria-label="Plain-English scenario verdict"
            className="apple-bento-card"
            style={{
              padding: '1.25rem 1.4rem',
            }}
          >
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.055em',
                color: '#6E6E73',
                marginBottom: '0.35rem',
              }}
            >
              Verdict · {activeScenario.modeLabel}
            </div>
            <p
              style={{
                fontSize: '1.0625rem',
                color: '#1D1D1F',
                lineHeight: 1.52,
                letterSpacing: '-0.01em',
                margin: 0,
              }}
            >
              {activeScenario.plainEnglishVerdict}
            </p>
          </section>

          {/* 4. 2x2 Apple Bento Metric Grid */}
          <section
            aria-label="Key scenario metrics"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
              gap: '0.85rem',
            }}
          >
            {/* Card A: Assistance Range + MIHU Discount */}
            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.2rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.725rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Stackable Assistance (Min–Max)
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.55rem',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: '#1D1D1F',
                  marginTop: '0.3rem',
                }}
              >
                ${activeScenario.minAssistanceUsd.toLocaleString()} – $
                {activeScenario.maxAssistanceUsd.toLocaleString()}
              </div>
              <div
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 500,
                  color: activeScenario.mihuEligible ? '#1B4332' : '#6E6E73',
                  marginTop: '0.4rem',
                  lineHeight: 1.45,
                }}
              >
                {activeScenario.mihuEligible
                  ? '+ $100k–$250k MIHU price-capped unit discount'
                  : activeScenario.mihuEquityDiscountNote}
              </div>
            </div>

            {/* Card B: Max Buying Power & Back-End DTI */}
            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.2rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.725rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Estimated Max Buying Power
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.55rem',
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: '#1D1D1F',
                  marginTop: '0.3rem',
                }}
              >
                ${activeScenario.estimatedMaxBuyingPowerUsd.toLocaleString()}
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '0.8125rem',
                  color: '#6E6E73',
                  marginTop: '0.4rem',
                  lineHeight: 1.45,
                }}
              >
                ${activeScenario.estimatedMaxFirstMortgageUsd.toLocaleString()} 1st loan (~
                {activeScenario.estimatedInterestRatePercent}%) ·{' '}
                {activeScenario.estimatedBackEndDtiPercent}% Back-End DTI ($
                {activeScenario.activeMonthlyDebtUsd}/mo debts)
              </div>
            </div>

            {/* Card C: Qualifying Loan Income vs 4-Person Household Income */}
            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.2rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.725rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Qualifying vs. Household Income
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  letterSpacing: '-0.015em',
                  color: '#1D1D1F',
                  marginTop: '0.3rem',
                }}
              >
                ${activeScenario.loanQualifyingIncomeUsd.toLocaleString()} Loan · $
                {activeScenario.totalHouseholdIncomeUsd.toLocaleString()} Cap
              </div>
              <div
                style={{
                  fontSize: '0.8125rem',
                  color: '#6E6E73',
                  marginTop: '0.4rem',
                  lineHeight: 1.45,
                }}
              >
                {activeScenario.incomeCountingRuleSummary}
              </div>
            </div>

            {/* Card D: Effective Middle FICO & Lowest-Middle-Score Rule */}
            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.2rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.725rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                }}
              >
                Effective Middle FICO (2/4/5)
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  marginTop: '0.3rem',
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '1.55rem',
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: '#1D1D1F',
                  }}
                >
                  {activeScenario.evaluatedCreditScore}
                </span>
                <span
                  style={{
                    borderRadius: '9999px',
                    padding: '0.18rem 0.65rem',
                    fontSize: '0.725rem',
                    fontWeight: 600,
                    backgroundColor:
                      activeScenario.evaluatedCreditScore >= 640
                        ? 'rgba(165, 214, 167, 0.28)'
                        : '#FFFFFF',
                    color:
                      activeScenario.evaluatedCreditScore >= 640
                        ? '#1B4332'
                        : '#6E6E73',
                    border: '1px solid rgba(0, 0, 0, 0.05)',
                  }}
                >
                  {activeScenario.evaluatedCreditScore >= 720
                    ? '720+ SmartBuy & MMP'
                    : activeScenario.evaluatedCreditScore >= 640
                    ? '640+ MMP, SDLP & MIHU'
                    : activeScenario.evaluatedCreditScore >= 620
                    ? '620–639 MIHU, SDLP & GSE'
                    : 'Below 620 Floor'}
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.8125rem',
                  color: '#6E6E73',
                  marginTop: '0.4rem',
                  lineHeight: 1.45,
                }}
              >
                {activeScenario.creditScoreRuleSummary}
              </div>
            </div>
          </section>

          {/* 5. Recommended Loan & Assistance Stack Bento Card */}
          {activeScenario.recommendedStack && (
            <section
              aria-label="Recommended loan and grant stack"
              className="apple-bento-card"
              style={{
                padding: '1.25rem 1.4rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.4rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.055em',
                    color: '#6E6E73',
                  }}
                >
                  Recommended Loan &amp; Assistance Stack
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: '#1B4332',
                  }}
                >
                  Up to $
                  {activeScenario.recommendedStack.estimatedAssistanceUsd.toLocaleString()}{' '}
                  Stackable
                </span>
              </div>

              <div
                style={{
                  fontSize: '1.0625rem',
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                  color: '#1D1D1F',
                }}
              >
                {activeScenario.recommendedStack.label}
              </div>

              <p
                style={{
                  fontSize: '0.9125rem',
                  color: '#6E6E73',
                  lineHeight: 1.5,
                  margin: '0.35rem 0 0 0',
                }}
              >
                {activeScenario.recommendedStack.summary}
              </p>
            </section>
          )}

          {/* 6. Pros & Watchouts Bento Grid */}
          <section
            aria-label="Scenario pros and cons"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '0.85rem',
            }}
          >
            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.15rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#1B4332',
                  marginBottom: '0.55rem',
                }}
              >
                Advantages
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '1.1rem',
                  fontSize: '0.9rem',
                  color: '#1D1D1F',
                  lineHeight: 1.52,
                }}
              >
                {activeScenario.pros.map((pro, idx) => (
                  <li key={idx} style={{ marginBottom: '0.4rem' }}>
                    {pro}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="apple-bento-card"
              style={{ borderRadius: '24px', padding: '1.15rem 1.3rem' }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.055em',
                  color: '#6E6E73',
                  marginBottom: '0.55rem',
                }}
              >
                Trade-Offs
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: '1.1rem',
                  fontSize: '0.9rem',
                  color: '#1D1D1F',
                  lineHeight: 1.52,
                }}
              >
                {activeScenario.cons.map((con, idx) => (
                  <li key={idx} style={{ marginBottom: '0.4rem' }}>
                    {con}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 7. All 12 Evaluated Programs in Apple Soft-Gray Bento Container */}
          <section
            aria-label="Program qualification breakdown"
            className="apple-bento-card"
            style={{
              padding: '1.25rem',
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
                marginBottom: '0.85rem',
                padding: '0 0.25rem',
              }}
            >
              All {activeScenario.programEvaluations.length} Programs Evaluated (
              {activeScenario.eligiblePrograms.length} Eligible ·{' '}
              {activeScenario.blockedPrograms.length} Blocked)
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
              }}
            >
              {activeScenario.programEvaluations.map((ev) => {
                const isEligible = ev.status === 'eligible';
                const isConditional = ev.status === 'conditional';
                const isExpanded = expandedProgramId === ev.programId;

                return (
                  <button
                    key={ev.programId}
                    type="button"
                    onClick={() =>
                      setExpandedProgramId((prev) =>
                        prev === ev.programId ? null : ev.programId
                      )
                    }
                    aria-expanded={isExpanded}
                    className="apple-inner-white-card"
                    style={{
                      width: '100%',
                      padding: '0.85rem 1.1rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'background-color 180ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.45rem',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.9375rem',
                            fontWeight: 600,
                            letterSpacing: '-0.01em',
                            color: '#1D1D1F',
                          }}
                        >
                          {ev.program.short_name}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <span
                          className="tabular-nums"
                          style={{
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            color: '#1D1D1F',
                          }}
                        >
                          {formatProgramBenefitDisplay(ev)}
                        </span>

                        <span
                          style={{
                            borderRadius: '9999px',
                            padding: '0.16rem 0.65rem',
                            fontSize: '0.725rem',
                            fontWeight: 600,
                            backgroundColor: isEligible
                              ? 'rgba(165, 214, 167, 0.28)'
                              : '#F5F5F7',
                            color: isEligible ? '#1B4332' : '#6E6E73',
                            border: isEligible
                              ? '1px solid rgba(102, 187, 106, 0.34)'
                              : '1px solid rgba(0, 0, 0, 0.04)',
                          }}
                        >
                          {isEligible
                            ? '✓ Eligible'
                            : isConditional
                            ? 'Conditional'
                            : 'Blocked'}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="hoco-view-fade" style={{ marginTop: '0.55rem' }}>
                        <div
                          className="tabular-nums"
                          style={{
                            fontSize: '0.785rem',
                            color: '#6E6E73',
                          }}
                        >
                          {ev.program.jurisdiction} · {ev.incomeRuleLabel} (Cap $
                          {ev.program.eligibility.household_size_4_income_max_usd.toLocaleString()}
                          ) · {ev.program.eligibility.min_credit_score}+ FICO
                        </div>

                        {!ev.isEligible && ev.primaryBlockReason && (
                          <div
                            style={{
                              marginTop: '0.45rem',
                              borderRadius: '12px',
                              backgroundColor: '#F5F5F7',
                              padding: '0.5rem 0.75rem',
                              fontSize: '0.8125rem',
                              color: '#6E6E73',
                              lineHeight: 1.45,
                            }}
                          >
                            {ev.primaryBlockReason}
                          </div>
                        )}

                        {ev.isEligible && ev.conditionalNotes.length > 0 && (
                          <div
                            style={{
                              marginTop: '0.35rem',
                              fontSize: '0.8rem',
                              color: '#6E6E73',
                              lineHeight: 1.45,
                            }}
                          >
                            Note: {ev.conditionalNotes[0]}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Frosted-Glass Footer */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            zIndex: 20,
            background: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'saturate(180%) blur(20px)',
            WebkitBackdropFilter: 'saturate(180%) blur(20px)',
            borderTop: '1px solid rgba(0, 0, 0, 0.06)',
            padding: '1rem 1.75rem calc(1rem + env(safe-area-inset-bottom, 0px))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary-clean"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-sage-3d"
          >
            <svg
              aria-hidden="true"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            <span>Apply</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
