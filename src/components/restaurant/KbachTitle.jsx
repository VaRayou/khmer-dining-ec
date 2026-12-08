import React, { useId } from 'react';

/**
 * Traditional Khmer Kbach (ក្បាច់ខ្មែរ) gilded ornamental wing.
 * Echoes Angkor flame-scroll & lotus-bud motifs to frame royal Moul typography.
 */
function KbachWing({ flip = false, gradId }) {
  return (
    <svg
      className={`nh-kbach__wing ${flip ? 'is-flipped' : ''}`}
      viewBox="0 0 64 28"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="64" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9E7C44" stopOpacity="0.45" />
          <stop offset="52%" stopColor="#D7B77E" />
          <stop offset="100%" stopColor="#F5E2B3" />
        </linearGradient>
      </defs>
      {/* Tapered kbach main spine & flame tail */}
      <path
        d="M2 14.5C11 14.5 17 14.2 25 13.5C31.5 13 36.8 10.6 41.2 6.8C43.2 5.1 45.4 4.2 47.4 4.6C45.3 6.4 44.3 8.8 45.2 10.6C46.3 12.6 49.4 12.9 52.8 11.4C50.7 13.4 49.8 14.2 58 14.5C49.8 14.8 50.7 15.6 52.8 17.6C49.4 16.1 46.3 16.4 45.2 18.4C44.3 20.2 45.3 22.6 47.4 24.4C45.4 24.8 43.2 23.9 41.2 22.2C36.8 18.4 31.5 16 25 15.5C17 14.8 11 14.5 2 14.5Z"
        stroke={`url(#${gradId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={`url(#${gradId})`}
        fillOpacity="0.16"
      />
      {/* Upper & lower Angkor leaf curls */}
      <path
        d="M20 13.4C23.2 10.5 26.8 8.3 30.8 7.8C29.1 9.5 28.5 11.1 29.4 12.2"
        stroke={`url(#${gradId})`}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M20 15.6C23.2 18.5 26.8 20.7 30.8 21.2C29.1 19.5 28.5 17.9 29.4 16.8"
        stroke={`url(#${gradId})`}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Lotus bud diamond finial */}
      <path
        d="M58.5 14.5L61 11.8L63.2 14.5L61 17.2L58.5 14.5Z"
        fill={`url(#${gradId})`}
      />
      <circle cx="38" cy="14.5" r="1.4" fill={`url(#${gradId})`} />
    </svg>
  );
}

/**
 * Framed Royal Khmer (Moul) dish title with mirrored Kbach Khmer gold flourishes.
 */
function KbachTitle({ text, className = '' }) {
  const uid = useId().replace(/:/g, '');
  if (!text) return null;

  return (
    <div className={`nh-kbach ${className}`.trim()}>
      <div className="nh-kbach__row">
        <KbachWing gradId={`kb-l-${uid}`} />
        <span className="nh-dish-kh" lang="km">{text}</span>
        <KbachWing flip gradId={`kb-r-${uid}`} />
      </div>
      <div className="nh-kbach__rule" aria-hidden="true">
        <span className="nh-kbach__line" />
        <span className="nh-kbach__diamond" />
        <span className="nh-kbach__line nh-kbach__line--r" />
      </div>
    </div>
  );
}

export default KbachTitle;
