import type { SVGProps } from 'react';

interface KalMascotProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Kal — Hand-crafted living 2D SVG companion matching our Three.js 3D Kal hourglass.
 * Features gentle blinking eyes, warm sand chamber, and indigo time sand.
 */
export function KalMascot({ size = 28, className, ...props }: KalMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="7" y="3.5" width="22" height="3" rx="1.5" fill="var(--ink)" />
      <rect x="7" y="29.5" width="22" height="3" rx="1.5" fill="var(--ink)" />
      <path
        d="M10 6.5v4.6c0 3.4 3.4 5.6 8 6.9 4.6-1.3 8-3.5 8-6.9V6.5"
        fill="var(--mod-habit-bg)"
        stroke="var(--ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 29.5v-4.6c0-3.4 3.4-5.6 8-6.9 4.6 1.3 8 3.5 8 6.9v4.6"
        fill="var(--surface)"
        stroke="var(--ink)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Bottom indigo sand */}
      <path d="M12.5 29h11c-1.2-3.4-3.1-5.2-5.5-5.2s-4.3 1.8-5.5 5.2z" fill="var(--primary)" />
      {/* Falling grains */}
      <circle cx="18" cy="20.4" r="1.15" fill="var(--primary)" />
      <circle cx="18" cy="23.2" r="0.9" fill="var(--primary)" opacity="0.65" />
      {/* Friendly blinking eyes on upper chamber */}
      <g className="alive-blink">
        <circle cx="15.3" cy="11.2" r="1.25" fill="var(--ink)" />
        <circle cx="20.7" cy="11.2" r="1.25" fill="var(--ink)" />
      </g>
      <path d="M16.6 13.7c.8.8 2 .8 2.8 0" stroke="var(--ink)" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}
