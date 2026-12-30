import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

interface SplitWordTitleProps {
  text: string;
  as?: 'h1' | 'h2';
  className?: string;
}

/**
 * Word-by-word GSAP ScrollTrigger reveal (manual JSX word split, StrictMode-proof via useGSAP).
 * Only animates transform (yPercent) and opacity; skips animation under prefers-reduced-motion.
 */
export function SplitWordTitle({ text, as = 'h1', className = '' }: SplitWordTitleProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);

  useGSAP(
    () => {
      const el = containerRef.current;
      if (!el) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const words = el.querySelectorAll<HTMLElement>('[data-word-inner]');
      if (words.length === 0) return;

      gsap.fromTo(
        words,
        { yPercent: 110, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.05,
          ease: 'power3.out',
          clearProps: 'willChange',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        }
      );
    },
    { scope: containerRef, dependencies: [text], revertOnUpdate: true }
  );

  const Tag = as;
  const parts = text.split(/\s+/).filter(Boolean);

  return (
    <Tag ref={containerRef} className={className} style={{ color: 'var(--ink)' }}>
      {parts.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom mr-[0.28em]"
        >
          <span data-word-inner className="inline-block will-change-transform">
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}
