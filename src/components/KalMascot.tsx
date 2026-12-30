import type { SVGProps } from 'react';

interface KalMascotProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Kal — Custom hand-drawn geometric hourglass SVG mascot for .kala.
 * Designed strictly for Opsi A (Kertas & Waktu): 1.5px stroke, warm sand + indigo accent.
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
      <path d="M8 5h20M8 31h20" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M10.5 5v4.8c0 3.5 3.3 6 7.5 8.2 4.2-2.2 7.5-4.7 7.5-8.2V5"
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 31v-4.8c0-3.5 3.3-6 7.5-8.2 4.2 2.2 7.5 4.7 7.5 8.2V31"
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 10.5h9c-.6 2.1-2.2 3.8-4.5 5-2.3-1.2-3.9-2.9-4.5-5z"
        fill="var(--mod-habit-border)"
      />
      <path
        d="M12.5 30.2h11c-1.2-3.4-3.1-5.2-5.5-5.2s-4.3 1.8-5.5 5.2z"
        fill="var(--primary)"
      />
      <circle cx="18" cy="21" r="1.1" fill="var(--primary)" />
      <circle cx="18" cy="23.5" r="0.85" fill="var(--primary)" opacity="0.65" />
    </svg>
  );
}
