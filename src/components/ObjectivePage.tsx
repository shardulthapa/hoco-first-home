import React from 'react';

export interface ObjectivePageProps {
  onGoToSteps: () => void;
}

export const ObjectivePage: React.FC<ObjectivePageProps> = ({ onGoToSteps }) => {
  return (
    <main
      aria-labelledby="objective-page-heading"
      className="hoco-zero-scroll-stage hoco-view-fade"
      style={{ alignItems: 'center', textAlign: 'center' }}
    >
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div
          style={{
            fontSize: '0.8125rem',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: '#6E6E73',
            marginBottom: '1rem',
          }}
        >
          Howard County, Maryland · First-Time Homebuyer Guide
        </div>

        <h1
          id="objective-page-heading"
          className="apple-step-headline"
          style={{
            fontSize: 'clamp(34px, 4.4vw, 46px)',
            marginBottom: '1.35rem',
          }}
        >
          Your clear path from renter to Howard County homeowner.
        </h1>

        <p
          className="apple-body-muted"
          style={{
            fontSize: 'clamp(19px, 2.2vw, 22px)',
            lineHeight: 1.55,
            margin: '0 auto 2.5rem',
            maxWidth: '34rem',
          }}
        >
          This guide walks your family through Howard County’s MIHU and $40,000
          SDLP down-payment grants alongside Maryland’s state programs—helping you
          avoid costly credit and deadline traps and reach closing one calm step
          at a time.
        </p>

        <button
          type="button"
          onClick={onGoToSteps}
          className="btn-sage-3d"
          style={{
            minWidth: '188px',
            fontSize: '1.0625rem',
            padding: '1rem 2.25rem',
          }}
        >
          <span>Go to Steps</span>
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
