export const FPS = 30;
export const DURATION_S = 26;
export const TOTAL_FRAMES = FPS * DURATION_S; // 780 frames

// Act frame boundaries (exact shared timing contract with sfx_cues.json)
export const ACTS = {
  act1Start: 0,
  act1End: 120,     // 0.00s - 4.00s: Brand & Kal Hook
  act2Start: 120,
  act2End: 276,     // 4.00s - 9.20s: Desktop Dashboard Showcase
  act3Start: 276,
  act3End: 432,     // 9.20s - 14.40s: Living Characters & Quick Record Typing
  act4Start: 432,
  act4End: 600,     // 14.40s - 20.00s: Dark Mode + Mobile PWA Offline-First
  act5Start: 600,
  act5End: 780,     // 20.00s - 26.00s: Tech Stack & Live URL Finale
} as const;

// Sample-accurate shared timestamps (seconds) locked 1:1 with sfx_cues.json
export const TIMINGS = {
  brandImpactS: 0.70,
  act2CutS: 4.00,
  act2PillsS: [5.40, 6.00, 6.60] as const,
  act3CutS: 9.20,
  quickTypingText: 'Makan siang Rp25.000',
  quickTypingStartS: 10.60,
  quickTypingEndS: 12.10,
  quickClickSaveS: 12.45,
  quickToastS: 12.75,
  act4CutS: 14.40,
  act4BadgesS: [16.00, 16.55, 17.10] as const,
  act5CutS: 20.00,
  urlText: 'kala-sigma-livid.vercel.app',
  urlTypingStartS: 21.30,
  urlTypingEndS: 22.85,
} as const;

export function secToFrame(sec: number): number {
  return Math.round(sec * FPS);
}

export function typedLengthAt(frame: number, text: string, startS: number, endS: number): number {
  const startF = secToFrame(startS);
  const endF = secToFrame(endS);
  if (frame < startF) return 0;
  if (frame >= endF) return text.length;
  const progress = (frame - startF) / Math.max(1, endF - startF);
  return Math.min(text.length, Math.floor(progress * text.length) + 1);
}
