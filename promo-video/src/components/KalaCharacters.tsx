import React from 'react';

interface FrameProps {
  frame: number;
  size?: number;
}

/** Deterministic blink scaleY from frame (zero CSS animation!) */
function blinkScale(frame: number, period = 105, offset = 0): number {
  const phase = (frame + offset) % period;
  if (phase >= 82 && phase <= 88) {
    const mid = Math.abs(phase - 85) / 3;
    return 0.1 + mid * 0.9;
  }
  return 1;
}

export const KalVectorAnimated: React.FC<FrameProps & { dark?: boolean }> = ({
  frame,
  size = 128,
  dark = false,
}) => {
  const ink = dark ? '#F0EAE0' : '#23213A';
  const primary = dark ? '#867EE8' : '#4F46A5';
  const topSand = dark ? '#F5DE9F' : '#FFE4A1';
  const glassFill = dark ? '#1D1B18' : '#FFFFFF';

  const bobY = Math.sin(frame * 0.11) * 4;
  const tilt = Math.sin(frame * 0.08) * 2.5;
  const eyeSy = blinkScale(frame, 96, 12);
  const grain1Y = 20 + ((frame * 0.35) % 8);
  const grain2Y = 20 + (((frame * 0.35) + 4) % 8);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      style={{
        transform: `translateY(${bobY}px) rotate(${tilt}deg)`,
        transformOrigin: '50% 85%',
      }}
    >
      {/* Subtle orbital ring */}
      <ellipse
        cx="32"
        cy="34"
        rx="27"
        ry="9"
        stroke={primary}
        strokeWidth="1.4"
        strokeOpacity="0.32"
        transform={`rotate(${-14 + Math.sin(frame * 0.05) * 4} 32 34)`}
      />
      {/* Caps */}
      <rect x="13" y="7" width="38" height="5.5" rx="2.75" fill={ink} />
      <rect x="13" y="51.5" width="38" height="5.5" rx="2.75" fill={ink} />
      {/* Gold accent trims */}
      <rect x="15" y="12.5" width="34" height="2" rx="1" fill="#E8B95B" />
      <rect x="15" y="49.5" width="34" height="2" rx="1" fill="#E8B95B" />
      {/* Upper chamber */}
      <path
        d="M18 14.5v7.5c0 5.8 5.8 9.2 14 11 8.2-1.8 14-5.2 14-11v-7.5H18z"
        fill={topSand}
        stroke={ink}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Lower chamber */}
      <path
        d="M18 49.5V42c0-5.8 5.8-9.2 14-11 8.2 1.8 14 5.2 14 11v7.5H18z"
        fill={glassFill}
        stroke={ink}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Indigo bottom sand */}
      <path d="M21 49h22c-2.2-6-5.6-9.2-11-9.2s-8.8 3.2-11 9.2z" fill={primary} />
      {/* Falling grains */}
      <circle cx="32" cy={16 + grain1Y * 0.85} r="1.7" fill={primary} />
      <circle cx="32" cy={16 + grain2Y * 0.85} r="1.35" fill="#E8B95B" />
      {/* Living Eyes & Smile */}
      <g transform={`translate(32 22.5) scale(1 ${eyeSy}) translate(-32 -22.5)`}>
        <circle cx="26.5" cy="22.5" r="2.7" fill={ink} />
        <circle cx="27.3" cy="21.6" r="0.9" fill="#FFFFFF" />
        <circle cx="37.5" cy="22.5" r="2.7" fill={ink} />
        <circle cx="38.3" cy="21.6" r="0.9" fill="#FFFFFF" />
      </g>
      <ellipse cx="22.8" cy="26" rx="2.3" ry="1.2" fill="#FF9E8A" fillOpacity="0.8" />
      <ellipse cx="41.2" cy="26" rx="2.3" ry="1.2" fill="#FF9E8A" fillOpacity="0.8" />
      <path d="M29.2 26.2c1.4 1.6 4.2 1.6 5.6 0" stroke={ink} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
};

export const WalletBuddyAnimated: React.FC<FrameProps> = ({ frame, size = 104 }) => {
  const coinY = Math.sin(frame * 0.14) * 3.5;
  const eyeSy = blinkScale(frame, 88, 5);
  const breathe = 1 + Math.sin(frame * 0.1) * 0.03;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      style={{ transform: `scaleY(${breathe})`, transformOrigin: '50% 95%' }}
    >
      <g transform={`translate(0 ${coinY})`}>
        <circle cx="34" cy="13" r="7.5" fill="#FFE07D" stroke="#23213A" strokeWidth="2.2" />
        <path d="M34 9.8v6.4M32.2 11.4h3.2" stroke="#8C5B0A" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <rect x="6" y="16" width="40" height="30" rx="10" fill="#FFE8A3" stroke="#23213A" strokeWidth="2.3" />
      <rect x="36" y="26" width="14" height="10" rx="5" fill="#C5E8CD" stroke="#23213A" strokeWidth="2.2" />
      <circle cx="41.5" cy="31" r="2.1" fill="#23213A" />
      <g transform={`translate(23 31) scale(1 ${eyeSy}) translate(-23 -31)`}>
        <circle cx="17.5" cy="31" r="2.6" fill="#23213A" />
        <circle cx="18.3" cy="30.2" r="0.9" fill="#FFFFFF" />
        <circle cx="28.5" cy="31" r="2.6" fill="#23213A" />
        <circle cx="29.3" cy="30.2" r="0.9" fill="#FFFFFF" />
      </g>
      <ellipse cx="14.2" cy="34.8" rx="2.4" ry="1.3" fill="#FF9E8A" fillOpacity="0.8" />
      <ellipse cx="31.8" cy="34.8" rx="2.4" ry="1.3" fill="#FF9E8A" fillOpacity="0.8" />
      <path d="M20.5 34.8c1.4 1.8 3.6 1.8 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const HeartBuddyAnimated: React.FC<FrameProps> = ({ frame, size = 100 }) => {
  const beatPhase = frame % 36;
  const beat = beatPhase < 6 ? 1 + Math.sin((beatPhase / 6) * Math.PI) * 0.08 : beatPhase >= 9 && beatPhase < 14 ? 1 + Math.sin(((beatPhase - 9) / 5) * Math.PI) * 0.05 : 1;
  const eyeSy = blinkScale(frame, 94, 30);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      style={{ transform: `scale(${beat})`, transformOrigin: '50% 60%' }}
    >
      <path
        d="M28 47S9 35.2 9 21.8C9 14.7 14.4 9.5 21 9.5c3.8 0 6.3 2 7 4.2.7-2.2 3.2-4.2 7-4.2 6.6 0 12 5.2 12 12.3C47 35.2 28 47 28 47z"
        fill="#FF9F8E"
        stroke="#23213A"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M16 18c1.2-2.2 3.2-3.3 5.2-3.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <g transform={`translate(28 25.5) scale(1 ${eyeSy}) translate(-28 -25.5)`}>
        <circle cx="22.5" cy="25.5" r="2.5" fill="#23213A" />
        <circle cx="23.2" cy="24.7" r="0.85" fill="#FFFFFF" />
        <circle cx="33.5" cy="25.5" r="2.5" fill="#23213A" />
        <circle cx="34.2" cy="24.7" r="0.85" fill="#FFFFFF" />
      </g>
      <path d="M25.5 29.8c1.3 1.7 3.7 1.7 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

export const BookBuddyAnimated: React.FC<FrameProps> = ({ frame, size = 100 }) => {
  const sway = Math.sin(frame * 0.11 + 1.4) * 3;
  const eyeSy = blinkScale(frame, 102, 48);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      style={{ transform: `rotate(${sway}deg)`, transformOrigin: '50% 95%' }}
    >
      <path d="M35 8v10l3.2-2.5L41.4 18V8" fill="#FF9F8E" stroke="#23213A" strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M11 13.5A5.5 5.5 0 0 1 16.5 8H44v34H16.5A5.5 5.5 0 0 0 11 47.5v-34z"
        fill="#A8BAFF"
        stroke="#23213A"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M11 42h33v6.5H16.5A5.5 5.5 0 0 1 11 43v-1z" fill="#FFFFFF" stroke="#23213A" strokeWidth="2.2" />
      <g transform={`translate(28 24.5) scale(1 ${eyeSy}) translate(-28 -24.5)`}>
        <circle cx="22.8" cy="24.5" r="2.5" fill="#23213A" />
        <circle cx="23.6" cy="23.7" r="0.85" fill="#FFFFFF" />
        <circle cx="33.8" cy="24.5" r="2.5" fill="#23213A" />
        <circle cx="34.6" cy="23.7" r="0.85" fill="#FFFFFF" />
      </g>
      <path d="M25.8 28.5c1.3 1.7 3.7 1.7 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Official .kala App Brand Lockup (Glass Hourglass Kal Mark + 6-Color Editorial Spectrum + .kala Wordmark)
 */
export const KalaBrandLockup: React.FC<{
  frame: number;
  iconSize?: number;
  fontSize?: number;
  dark?: boolean;
}> = ({ frame, iconSize = 116, fontSize = 92, dark = false }) => {
  const ink = dark ? '#F4EEE4' : '#221F3B';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: Math.round(iconSize * 0.24) }}>
      <div
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: Math.round(iconSize * 0.28),
          backgroundColor: dark ? '#1D1B19' : '#FFFFFF',
          border: dark ? '2px solid rgba(244,238,228,0.16)' : '2px solid rgba(34,31,59,0.12)',
          boxShadow: dark ? '0 14px 36px rgba(0,0,0,0.35)' : '0 14px 36px rgba(34,31,59,0.09)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Crisp 6-Color Top Editorial Accent Strip */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: Math.max(4, Math.round(iconSize * 0.05)),
            display: 'flex',
          }}
        >
          <span style={{ flex: 1, backgroundColor: '#189A4E' }} />
          <span style={{ flex: 1, backgroundColor: '#E3532B' }} />
          <span style={{ flex: 1, backgroundColor: '#D98A08' }} />
          <span style={{ flex: 1, backgroundColor: '#4F46E5' }} />
          <span style={{ flex: 1, backgroundColor: '#0C8AC9' }} />
          <span style={{ flex: 1, backgroundColor: '#9333EA' }} />
        </div>
        <KalVectorAnimated frame={frame} size={Math.round(iconSize * 0.78)} dark={dark} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <div
          style={{
            fontFamily: '"Plus Jakarta Sans", "Segoe UI", -apple-system, sans-serif',
            fontSize,
            fontWeight: 700,
            letterSpacing: '-0.035em',
            color: ink,
            lineHeight: 0.96,
          }}
        >
          .kala
        </div>
      </div>
    </div>
  );
};

/**
 * Crisp Editorial Vector Pointer with Tactile Click Press & Ripple Ring
 */
export const WorldCursor: React.FC<{
  x: number;
  y: number;
  opacity: number;
  clickProgress: number; // 0 = idle, (0..1] = click press + expanding ring
}> = ({ x, y, opacity, clickProgress }) => {
  if (opacity <= 0.01) return null;
  const pressScale =
    clickProgress > 0 && clickProgress < 0.35
      ? 1 - Math.sin((clickProgress / 0.35) * Math.PI) * 0.18
      : 1;
  const ringScale = 0.4 + clickProgress * 2.1;
  const ringOpacity = clickProgress > 0 && clickProgress < 1 ? (1 - clickProgress) * 0.75 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        pointerEvents: 'none',
        opacity,
        zIndex: 40,
      }}
    >
      {ringOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: -22,
            top: -22,
            width: 44,
            height: 44,
            borderRadius: '50%',
            border: '3px solid #574AE2',
            transform: `scale(${ringScale})`,
            opacity: ringOpacity,
          }}
        />
      )}
      <svg
        width={38}
        height={38}
        viewBox="0 0 28 28"
        fill="none"
        style={{
          transform: `translate(-4px, -3px) scale(${pressScale})`,
          transformOrigin: '4px 3px',
          filter: 'drop-shadow(0 6px 12px rgba(34,31,59,0.28))',
        }}
      >
        <path
          d="M5 3.5L22.5 13.5L14.2 15.8L11.2 23.8L5 3.5Z"
          fill="#221F3B"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
