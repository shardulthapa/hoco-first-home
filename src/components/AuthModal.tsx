import React, { useEffect, useRef, useState } from 'react';
import type { AuthActionResult } from '../hooks/useNavigatorState';
import type {
  AuthenticatedUserProfile,
  CloudSyncStatus,
} from '../lib/progressSync';
import type { ProgressSummary } from '../types/dataContract';

export interface AuthModalProps {
  isOpen: boolean;
  isCloudConfigured: boolean;
  authUser: AuthenticatedUserProfile | null;
  syncStatus: CloudSyncStatus;
  syncErrorMessage: string | null;
  lastSyncedAtIso: string | null;
  hasLocalGuestWork: boolean;
  overallProgress: ProgressSummary;
  onSignInWithGoogle: () => Promise<AuthActionResult>;
  onSendMagicLink: (email: string) => Promise<AuthActionResult>;
  onSignInWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  onSignUpWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onClose: () => void;
}

type EmailAuthTab = 'magic_link' | 'password';
type PasswordFlowMode = 'sign_in' | 'sign_up';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  isCloudConfigured,
  authUser,
  syncStatus,
  syncErrorMessage,
  lastSyncedAtIso,
  hasLocalGuestWork,
  overallProgress,
  onSignInWithGoogle,
  onSendMagicLink,
  onSignInWithPassword,
  onSignUpWithPassword,
  onSignOut,
  onSyncNow,
  onClose,
}) => {
  const [emailTab, setEmailTab] = useState<EmailAuthTab>('magic_link');
  const [passwordFlow, setPasswordFlow] = useState<PasswordFlowMode>('sign_in');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  const modalCardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [authUser?.avatarUrl]);

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null);
      setIsSubmitting(false);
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

  const handleGoogleClick = async () => {
    setIsSubmitting(true);
    setFeedback(null);
    const res = await onSignInWithGoogle();
    setFeedback(res);
    setIsSubmitting(false);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setFeedback(null);

    if (emailTab === 'magic_link') {
      const res = await onSendMagicLink(email);
      setFeedback(res);
      setIsSubmitting(false);
      return;
    }

    if (passwordFlow === 'sign_in') {
      const res = await onSignInWithPassword(email, password);
      setFeedback(res);
      setIsSubmitting(false);
      if (res.ok) {
        onClose();
      }
      return;
    }

    const res = await onSignUpWithPassword(email, password);
    setFeedback(res);
    setIsSubmitting(false);
  };

  const formattedLastSync = lastSyncedAtIso
    ? (() => {
        try {
          return new Date(lastSyncedAtIso).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
        } catch {
          return 'Just now';
        }
      })()
    : 'Just now';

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
        aria-labelledby="auth-modal-title"
        className="hoco-modal-card"
        style={{ maxWidth: '30rem' }}
      >
        {/* Top Row: Eyebrow + Circular iOS Dismiss Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1rem',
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
            {authUser ? 'Cloud Account · RLS Protected' : 'Cross-Device Sync'}
          </span>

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

        {authUser ? (
          /* ================================================================
             SIGNED-IN ACCOUNT SHEET
             ================================================================ */
          <div>
            <div
              className="apple-bento-card"
              style={{
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.95rem',
                marginBottom: '1.1rem',
              }}
            >
              {authUser.avatarUrl && !avatarFailed ? (
                <img
                  src={authUser.avatarUrl}
                  alt=""
                  onError={() => setAvatarFailed(true)}
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '9999px',
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '9999px',
                    backgroundColor: '#A5D6A7',
                    color: '#1B4332',
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {authUser.initials}
                </div>
              )}

              <div style={{ minWidth: 0, flex: 1 }}>
                <h2
                  id="auth-modal-title"
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 600,
                    letterSpacing: '-0.018em',
                    color: '#1D1D1F',
                    margin: '0 0 0.2rem 0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {authUser.displayName}
                </h2>
                <div
                  style={{
                    fontSize: '0.875rem',
                    color: '#6E6E73',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {authUser.email}
                </div>
              </div>
            </div>

            <div
              className="apple-bento-card tabular-nums"
              style={{
                padding: '1.15rem 1.25rem',
                marginBottom: '1.25rem',
              }}
            >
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
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: '#1D1D1F',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '9999px',
                      backgroundColor:
                        syncStatus === 'error' ? '#86868B' : '#66BB6A',
                    }}
                  />
                  {syncStatus === 'syncing' || syncStatus === 'hydrating'
                    ? 'Syncing across devices…'
                    : syncStatus === 'error'
                    ? 'Sync paused'
                    : `Synced · ${formattedLastSync}`}
                </span>

                <span
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: '#1B4332',
                    backgroundColor: 'rgba(165, 214, 167, 0.28)',
                    padding: '0.2rem 0.65rem',
                    borderRadius: '9999px',
                  }}
                >
                  {overallProgress.completed}/{overallProgress.total} Steps (
                  {overallProgress.percent}%)
                </span>
              </div>

              <p
                style={{
                  fontSize: '0.84375rem',
                  color: '#6E6E73',
                  lineHeight: 1.5,
                  margin: 0,
                }}
              >
                {syncErrorMessage
                  ? syncErrorMessage
                  : 'Your checklist, income slider, and Single-vs-Joint settings are isolated to your account via Row-Level Security so you or your spouse can sign in on any device.'}
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.7rem',
              }}
            >
              <button
                type="button"
                onClick={onClose}
                className="btn-sage-3d"
                style={{ width: '100%' }}
              >
                Continue Roadmap
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.65rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    void onSyncNow();
                  }}
                  className="btn-secondary-clean"
                  style={{ flex: 1 }}
                >
                  Sync Now
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  className="btn-secondary-clean"
                  style={{ flex: 1 }}
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ================================================================
             SIGNED-OUT MULTI-METHOD SIGN-IN SHEET (GOOGLE + MAGIC LINK / PASSWORD + GUEST)
             ================================================================ */
          <div>
            <h2
              id="auth-modal-title"
              style={{
                fontSize: '1.65rem',
                fontWeight: 600,
                letterSpacing: '-0.024em',
                lineHeight: 1.18,
                color: '#1D1D1F',
                margin: '0 0 0.45rem 0',
              }}
            >
              Save &amp; resume anywhere
            </h2>

            <p
              style={{
                fontSize: '0.96875rem',
                lineHeight: 1.5,
                color: '#6E6E73',
                margin: '0 0 1.2rem 0',
              }}
            >
              Sign in individually or share an account with your spouse to sync
              your Howard County checklist and What-If numbers across every phone
              and laptop.
            </p>

            {/* Automatic Guest-to-Cloud Merge Assurance */}
            {hasLocalGuestWork && (
              <div
                className="tabular-nums"
                style={{
                  borderRadius: '18px',
                  backgroundColor: 'rgba(165, 214, 167, 0.22)',
                  border: '1px solid rgba(102, 187, 106, 0.32)',
                  padding: '0.75rem 1rem',
                  marginBottom: '1.15rem',
                  fontSize: '0.84375rem',
                  lineHeight: 1.45,
                  color: '#1B4332',
                  fontWeight: 500,
                }}
              >
                Seamless Guest migration ready — your current device progress (
                {overallProgress.completed} completed step
                {overallProgress.completed === 1 ? '' : 's'} &amp; What-If
                settings) will merge automatically when you sign in.
              </div>
            )}

            {/* Helpful Local Env Notice When Supabase Variables Are Not Set Yet */}
            {!isCloudConfigured && (
              <div
                className="apple-bento-card"
                style={{
                  borderRadius: '18px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.15rem',
                  fontSize: '0.8125rem',
                  lineHeight: 1.5,
                  color: '#6E6E73',
                }}
              >
                <strong style={{ color: '#1D1D1F', fontWeight: 600 }}>
                  Local Guest Mode Active:{' '}
                </strong>
                To enable live cloud sync, add{' '}
                <code style={{ color: '#1D1D1F' }}>VITE_SUPABASE_URL</code> and{' '}
                <code style={{ color: '#1D1D1F' }}>VITE_SUPABASE_ANON_KEY</code>{' '}
                to <code style={{ color: '#1D1D1F' }}>.env.local</code> (setup
                guide in <code style={{ color: '#1D1D1F' }}>README.md</code>).
              </div>
            )}

            {/* 1. Continue with Google */}
            <button
              type="button"
              onClick={() => {
                void handleGoogleClick();
              }}
              style={{
                width: '100%',
                minHeight: '50px',
                borderRadius: '16px',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                color: '#1D1D1F',
                fontSize: '0.96875rem',
                fontWeight: 600,
                letterSpacing: '-0.01em',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                cursor: 'pointer',
                transition: 'background-color 200ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Subtle Divider */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                margin: '1.1rem 0',
                color: '#6E6E73',
                fontSize: '0.78125rem',
              }}
            >
              <div
                style={{
                  flex: 1,
                  height: '1px',
                  backgroundColor: 'rgba(0, 0, 0, 0.06)',
                }}
              />
              <span>or with email</span>
              <div
                style={{
                  flex: 1,
                  height: '1px',
                  backgroundColor: 'rgba(0, 0, 0, 0.06)',
                }}
              />
            </div>

            {/* 2. iOS Segmented Sliding Pill: Email Magic Link vs. Password */}
            <div
              role="tablist"
              aria-label="Email authentication method"
              className="apple-segmented-control"
              style={{
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                marginBottom: '0.95rem',
              }}
            >
              <div
                aria-hidden="true"
                className="apple-segmented-pill-indicator"
                style={{
                  width: 'calc((100% - 8px) / 2)',
                  transform:
                    emailTab === 'magic_link'
                      ? 'translateX(0%)'
                      : 'translateX(100%)',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={emailTab === 'magic_link'}
                onClick={() => {
                  setEmailTab('magic_link');
                  setFeedback(null);
                }}
                className={`apple-segmented-btn ${
                  emailTab === 'magic_link' ? 'apple-segmented-btn-active' : ''
                }`}
              >
                Magic Link
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={emailTab === 'password'}
                onClick={() => {
                  setEmailTab('password');
                  setFeedback(null);
                }}
                className={`apple-segmented-btn ${
                  emailTab === 'password' ? 'apple-segmented-btn-active' : ''
                }`}
              >
                Password
              </button>
            </div>

            <form onSubmit={handleEmailSubmit}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem',
                }}
              >
                <div>
                  <label htmlFor="hoco-auth-email" className="hoco-sr-only">
                    Email address
                  </label>
                  <input
                    id="hoco-auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: '48px',
                      borderRadius: '14px',
                      border: '1px solid rgba(0, 0, 0, 0.06)',
                      backgroundColor: '#F5F5F7',
                      padding: '0.75rem 1rem',
                      fontSize: '1rem',
                      color: '#1D1D1F',
                      outline: 'none',
                    }}
                  />
                </div>

                {emailTab === 'password' && (
                  <div>
                    <label htmlFor="hoco-auth-password" className="hoco-sr-only">
                      Password
                    </label>
                    <input
                      id="hoco-auth-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={
                        passwordFlow === 'sign_in'
                          ? 'current-password'
                          : 'new-password'
                      }
                      placeholder="Password (6+ characters)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{
                        width: '100%',
                        minHeight: '48px',
                        borderRadius: '14px',
                        border: '1px solid rgba(0, 0, 0, 0.06)',
                        backgroundColor: '#F5F5F7',
                        padding: '0.75rem 1rem',
                        fontSize: '1rem',
                        color: '#1D1D1F',
                        outline: 'none',
                      }}
                    />

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginTop: '0.45rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordFlow((prev) =>
                            prev === 'sign_in' ? 'sign_up' : 'sign_in'
                          );
                          setFeedback(null);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          minHeight: '44px',
                          padding: '0.35rem 0.25rem',
                          fontSize: '0.8125rem',
                          fontWeight: 500,
                          color: '#6E6E73',
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                      >
                        {passwordFlow === 'sign_in'
                          ? 'Need an account? Create one'
                          : 'Already have an account? Sign in'}
                      </button>
                    </div>
                  </div>
                )}

                {feedback && (
                  <div
                    role="status"
                    style={{
                      borderRadius: '14px',
                      padding: '0.7rem 0.9rem',
                      fontSize: '0.84375rem',
                      lineHeight: 1.45,
                      backgroundColor: feedback.ok
                        ? 'rgba(165, 214, 167, 0.24)'
                        : '#F5F5F7',
                      color: feedback.ok ? '#1B4332' : '#1D1D1F',
                      border: feedback.ok
                        ? '1px solid rgba(102, 187, 106, 0.34)'
                        : '1px solid rgba(0, 0, 0, 0.06)',
                    }}
                  >
                    {feedback.message}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-sage-3d"
                  style={{ width: '100%', marginTop: '0.2rem' }}
                >
                  {isSubmitting
                    ? 'Working…'
                    : emailTab === 'magic_link'
                    ? 'Send Magic Link'
                    : passwordFlow === 'sign_in'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>
              </div>
            </form>

            {/* 3. Instant Zero-Wall Guest Escape Option */}
            <div
              style={{
                marginTop: '1.15rem',
                paddingTop: '1rem',
                borderTop: '1px solid rgba(0, 0, 0, 0.06)',
                textAlign: 'center',
              }}
            >
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary-clean"
                style={{ width: '100%' }}
              >
                Continue as Guest (Local Device)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
