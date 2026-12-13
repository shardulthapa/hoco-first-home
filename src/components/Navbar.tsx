import React, { useEffect, useState } from 'react';
import type {
  AuthenticatedUserProfile,
  CloudSyncStatus,
} from '../lib/progressSync';
import type { ProgressSummary } from '../types/dataContract';

export type ActiveMainView =
  | 'objective'
  | 'steps-hub'
  | 'parent-overview'
  | 'mini-steps'
  | 'focus'
  | 'progress'
  | 'roadmap';

export interface NavbarProps {
  activeView: ActiveMainView;
  isScenariosOpen: boolean;
  isAuthOpen: boolean;
  overallProgress: ProgressSummary;
  authUser: AuthenticatedUserProfile | null;
  syncStatus: CloudSyncStatus;
  onSelectView: (view: ActiveMainView) => void;
  onOpenScenarios: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  isScenariosOpen,
  isAuthOpen,
  overallProgress,
  authUser,
  syncStatus,
  onSelectView,
  onOpenScenarios,
  onOpenAuth,
}) => {
  const percent = Math.max(0, Math.min(100, overallProgress.percent));
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [authUser?.avatarUrl]);

  const syncLabel =
    syncStatus === 'syncing' || syncStatus === 'hydrating'
      ? 'Syncing…'
      : syncStatus === 'error'
      ? 'Retry'
      : 'Synced';

  const syncDotColor =
    syncStatus === 'error'
      ? '#86868B'
      : syncStatus === 'syncing' || syncStatus === 'hydrating'
      ? '#81C784'
      : '#66BB6A';

  const isStepsSectionActive =
    !isScenariosOpen &&
    (activeView === 'steps-hub' ||
      activeView === 'parent-overview' ||
      activeView === 'mini-steps' ||
      activeView === 'focus');

  return (
    <header className="apple-frosted-navbar">
      <div className="apple-navbar-inner">
        {/* Left: Clickable Brand Identity -> Dedicated Objective / About Page */}
        <button
          type="button"
          onClick={() => onSelectView('objective')}
          aria-current={activeView === 'objective' && !isScenariosOpen ? 'page' : undefined}
          aria-label="HoCo First-Home Objective and Overview"
          className="apple-navbar-brand-btn"
        >
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '26px',
              height: '26px',
              borderRadius: '8px',
              backgroundColor: activeView === 'objective' ? '#E8F5E9' : '#F5F5F7',
              color: activeView === 'objective' ? '#1B4332' : '#1D1D1F',
              flexShrink: 0,
              transition: 'background-color 200ms cubic-bezier(0.25, 1, 0.5, 1)',
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5" />
              <path d="M9.5 21v-6h5v6" />
            </svg>
          </span>

          <span className="apple-navbar-brand-text">
            HoCo<span className="apple-navbar-brand-suffix"> First-Home</span>
          </span>
        </button>

        {/* Center/Right: Steps | Roadmap | What-If | [X]% Progress Pill | Sign In */}
        <div className="apple-navbar-controls">
          <nav
            aria-label="Primary navigation"
            className="apple-navbar-links"
          >
            <button
              type="button"
              onClick={() => onSelectView('steps-hub')}
              aria-current={isStepsSectionActive ? 'page' : undefined}
              className={`apple-nav-link ${
                isStepsSectionActive ? 'apple-nav-link-active' : ''
              }`}
            >
              Steps
            </button>

            <button
              type="button"
              onClick={() => onSelectView('roadmap')}
              aria-current={
                activeView === 'roadmap' && !isScenariosOpen
                  ? 'page'
                  : undefined
              }
              className={`apple-nav-link ${
                activeView === 'roadmap' && !isScenariosOpen
                  ? 'apple-nav-link-active'
                  : ''
              }`}
            >
              Roadmap
            </button>

            <button
              type="button"
              onClick={onOpenScenarios}
              aria-expanded={isScenariosOpen}
              aria-haspopup="dialog"
              className={`apple-nav-link ${
                isScenariosOpen ? 'apple-nav-link-active' : ''
              }`}
            >
              What-If
            </button>
          </nav>

          {/* Clickable [X]% Progress Pill -> Dedicated Progress & Deadlines Page */}
          <button
            type="button"
            onClick={() => onSelectView('progress')}
            aria-current={
              activeView === 'progress' && !isScenariosOpen ? 'page' : undefined
            }
            aria-label={`Progress and deadlines: ${percent}% (${overallProgress.completed} of ${overallProgress.total} steps completed)`}
            title="View Progress & Deadlines"
            className={`tabular-nums apple-navbar-percent-btn ${
              activeView === 'progress' && !isScenariosOpen
                ? 'apple-navbar-percent-btn-active'
                : ''
            }`}
            style={{
              color:
                activeView === 'progress' || percent === 100
                  ? '#1B4332'
                  : '#6E6E73',
            }}
          >
            {percent}%
          </button>

          {/* Far-Right Minimalist Apple Account Pill */}
          {authUser ? (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-expanded={isAuthOpen}
              aria-haspopup="dialog"
              aria-label={`Account (${authUser.email || authUser.displayName}) — ${syncLabel}`}
              title={`${authUser.email || authUser.displayName} · ${syncLabel}`}
              className="apple-account-signin-pill"
              style={{ padding: '0.22rem 0.6rem 0.22rem 0.24rem' }}
            >
              {authUser.avatarUrl && !avatarFailed ? (
                <img
                  src={authUser.avatarUrl}
                  alt=""
                  onError={() => setAvatarFailed(true)}
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '9999px',
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <span
                  aria-hidden="true"
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '9999px',
                    backgroundColor: '#A5D6A7',
                    color: '#1B4332',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    letterSpacing: '-0.01em',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {authUser.initials}
                </span>
              )}

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.28rem',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  color: '#1D1D1F',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '9999px',
                    backgroundColor: syncDotColor,
                    flexShrink: 0,
                  }}
                />
                {syncLabel}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-expanded={isAuthOpen}
              aria-haspopup="dialog"
              className="apple-account-signin-pill"
            >
              <svg
                aria-hidden="true"
                className="apple-signin-icon"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="3.75" />
                <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
              </svg>
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Sleek Animated Progress Bar Along Bottom Edge of Frosted Navbar */}
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Overall journey progress: ${percent}% (${overallProgress.completed} of ${overallProgress.total} steps completed)`}
        className="apple-nav-progress-track"
      >
        <div
          className="apple-nav-progress-fill"
          style={{ width: `${percent}%` }}
        />
      </div>
    </header>
  );
};
