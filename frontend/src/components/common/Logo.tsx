import React from 'react';
import mascot from '../../assets/polypilot-mascot.png';

interface LogoProps {
  /** Height of the mascot mark in px; the wordmark scales with it. */
  size?: number;
  showText?: boolean;
  /** Show the "Automate · Generate · Upload" tagline under the wordmark. */
  tagline?: boolean;
  /** Render the wordmark in white (for use on the brand gradient). */
  inverse?: boolean;
  className?: string;
}

/** The PolyPilot mascot on its own, used for the icon, empty states and heroes. */
export const Mascot: React.FC<{ size?: number; className?: string; style?: React.CSSProperties }> = ({ size = 32, className = '', style }) => (
  <img
    src={mascot}
    width={size}
    height={size}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`pp-mascot ${className}`}
    style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, ...style }}
  />
);

export const Logo: React.FC<LogoProps> = ({ size = 30, showText = true, tagline = false, inverse = false, className = '' }) => (
  <div
    className={`pp-logo ${inverse ? 'pp-logo-inverse' : ''} ${className}`}
    style={{ gap: Math.round(size * 0.28) }}
    aria-label="PolyPilot"
    role="img"
  >
    <Mascot size={size} />
    {showText && (
      <span className="pp-logo-text">
        <span className="pp-logo-word" style={{ fontSize: Math.round(size * 0.66) }}>
          <span className="pp-logo-poly">Poly</span>
          <span className="pp-logo-pilot">Pilot</span>
        </span>
        {tagline && (
          <span className="pp-logo-tagline" style={{ fontSize: Math.max(10, Math.round(size * 0.22)) }}>
            Automate · Generate · Upload
          </span>
        )}
      </span>
    )}
  </div>
);
