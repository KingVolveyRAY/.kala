export const FPS = 30;
export const DURATION_S = 28;
export const TOTAL_FRAMES = FPS * DURATION_S; // 840 frames

// Viewport & Continuous World Dimensions (cinematic-camera wide connected world — zero station bleed)
export const VIEW_W = 1920;
export const VIEW_H = 1080;
export const WORLD_W = 6000;
export const WORLD_H = 3000;

export function secToFrame(sec: number): number {
  return Math.round(sec * FPS);
}

/**
 * Single Source of Truth for ALL visual events & 1:1 audio cues in sfx_cues.json.
 * Every click, keystroke, pan, zoom, and pop reads directly from this contract.
 */
export const TIMINGS = {
  // Station 1: Macro Logo & Living Kal (0.00s - 3.90s)
  logoShimmerS: 0.12,
  wordmarkImpactS: 0.70,
  modulePillsS: [1.45, 1.72, 1.99, 2.26, 2.53, 2.80] as const,

  // Station 2: Colorful Desktop Dashboard Tour (3.90s - 9.60s)
  camToDesktopStartS: 3.90,
  camToDesktopEndS: 4.57,
  camZoomCardsStartS: 5.25,
  camZoomCardsEndS: 5.85,
  clickKalS: 6.35,
  kalBubblePopS: 6.55,
  camPanLinimasaStartS: 7.35,
  camPanLinimasaEndS: 7.95,
  expenseTickS: [8.25, 8.55] as const,
  clickLinimasaS: 8.95,

  // Station 3: Interactive Catat Cepat POV (9.60s - 15.80s)
  camToQuickStartS: 9.60,
  camToQuickEndS: 10.27,
  pressKeyNS: 10.50,
  clickExpenseTabS: 10.95,
  quickTypingText: 'Kopi & makan siang Rp35.000',
  quickTypingStartS: 11.35,
  quickTypingEndS: 13.05,
  clickSaveBtnS: 13.50,
  undoToastPopS: 13.80,
  balanceTickS: [14.05, 14.25] as const,

  // Station 4: Dark Mode Toggle Click + Mobile PWA + Opt-in Modules (15.80s - 22.00s)
  camToDarkStartS: 15.80,
  camToDarkEndS: 16.53,
  clickThemeToggleS: 17.00,
  darkWipeDurationS: 0.65,
  camToMobileStartS: 18.15,
  camToMobileEndS: 18.75,
  featureCardsS: [19.00, 19.40, 19.80] as const,
  tapMobileFabS: 20.45,

  // Station 5: Grand Finale Logo + Live URL Typing (22.00s - 28.00s)
  camToFinaleStartS: 22.00,
  camToFinaleEndS: 22.80,
  stackChipsS: [23.05, 23.25, 23.45, 23.65] as const,
  urlText: 'kala-sigma-livid.vercel.app',
  urlTypingStartS: 24.00,
  urlTypingEndS: 25.55,
  clickOpenSiteS: 25.85,
  endHoldStartS: 26.10,
} as const;

export function typedLengthAt(frame: number, text: string, startS: number, endS: number): number {
  const startF = secToFrame(startS);
  const endF = secToFrame(endS);
  if (frame < startF) return 0;
  if (frame >= endF) return text.length;
  const progress = (frame - startF) / Math.max(1, endF - startF);
  return Math.min(text.length, Math.floor(progress * text.length) + 1);
}
