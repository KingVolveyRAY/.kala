import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import {
  FPS,
  TIMINGS,
  TOTAL_FRAMES,
  VIEW_H,
  VIEW_W,
  WORLD_H,
  WORLD_W,
  secToFrame,
  typedLengthAt,
} from './beats';
import { EASE, progressBetween } from './motion';
import {
  BookBuddyAnimated,
  HeartBuddyAnimated,
  KalaBrandLockup,
  KalVectorAnimated,
  WalletBuddyAnimated,
  WorldCursor,
} from './components/KalaCharacters';

const FONT_SANS = '"Plus Jakarta Sans", "Segoe UI", -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

const PAPER_BG = '#FAF8F4';
const INK = '#221F3B';
const SECONDARY = '#4B4766';
const MUTED = '#6B6785';
const PRIMARY = '#574AE2';
const CLAMP = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

/* ============================================================================
   STATION ANCHORS IN ONE CONTINUOUS 6000x3000 EDITORIAL WORLD
   Generous spacing guarantees ZERO neighbor bleed during holds, while dotted
   timeline rails guide the eye smoothly during 18-24f cinematic camera travel.
   ============================================================================ */
const S1 = { x: 1000, y: 740 };  // Macro .kala Official Logo + 6 Colorful Pills
const S2 = { x: 3000, y: 740 };  // Real Colorful Desktop Dashboard (left: 2440, top: 310)
const S3 = { x: 5000, y: 740 };  // Interactive Catat Cepat POV (left: 4400, top: 430)
const S4 = { x: 4600, y: 2140 }; // Dark Mode Wipe (left: 4000, top: 1710) + Mobile PWA
const S5 = { x: 1800, y: 2140 }; // Grand Finale .kala Official Logo + Live URL Typing

const CAM_T = [
  0,
  26,
  secToFrame(TIMINGS.camToDesktopStartS),    // 117
  secToFrame(TIMINGS.camToDesktopEndS),      // 137
  secToFrame(TIMINGS.camZoomCardsStartS),    // 158
  secToFrame(TIMINGS.camZoomCardsEndS),      // 176
  secToFrame(TIMINGS.camPanLinimasaStartS),  // 221
  secToFrame(TIMINGS.camPanLinimasaEndS),    // 239
  secToFrame(TIMINGS.camToQuickStartS),      // 288
  secToFrame(TIMINGS.camToQuickEndS),        // 308
  secToFrame(TIMINGS.camToDarkStartS),       // 474
  secToFrame(TIMINGS.camToDarkEndS),         // 496
  secToFrame(TIMINGS.camToMobileStartS),     // 545
  secToFrame(TIMINGS.camToMobileEndS),       // 563
  secToFrame(TIMINGS.camToFinaleStartS),     // 660
  secToFrame(TIMINGS.camToFinaleEndS),       // 684
  secToFrame(TIMINGS.endHoldStartS),         // 783
  TOTAL_FRAMES,                              // 840
];

const CAM_FX = [
  S1.x, S1.x, S1.x, S2.x, S2.x, S2.x + 170, S2.x + 170, S2.x - 165, S2.x - 165,
  S3.x, S3.x, S4.x, S4.x, S4.x + 485, S4.x + 485, S5.x, S5.x, S5.x,
];
const CAM_FY = [
  S1.y - 35, S1.y, S1.y, S2.y, S2.y, S2.y - 10, S2.y - 10, S2.y + 155, S2.y + 155,
  S3.y, S3.y, S4.y, S4.y, S4.y + 30, S4.y + 30, S5.y, S5.y, S5.y,
];
const CAM_Z = [
  1.30, 1.12, 1.12, 0.96, 0.96, 1.40, 1.40, 1.38, 1.38,
  1.10, 1.10, 0.98, 0.98, 1.16, 1.16, 1.16, 1.16, 1.18,
];

function clickPulseAt(frame: number, clickSec: number, durationFrames = 14): number {
  const start = secToFrame(clickSec);
  if (frame < start || frame > start + durationFrames) return 0;
  return (frame - start) / durationFrames;
}

function buttonRecoilAt(frame: number, clickSec: number): number {
  const f = frame - secToFrame(clickSec);
  if (f < 0 || f > 14) return 1;
  if (f <= 4) return interpolate(f, [0, 4], [1, 0.91], CLAMP);
  if (f <= 9) return interpolate(f, [4, 9], [0.91, 1.03], CLAMP);
  return interpolate(f, [9, 14], [1.03, 1], CLAMP);
}

/**
 * Computes single unified world-space cursor path locked directly to exact UI targets
 */
function getWorldCursorState(frame: number): {
  x: number;
  y: number;
  opacity: number;
  clickProgress: number;
} {
  const clickProgress = Math.max(
    clickPulseAt(frame, TIMINGS.clickKalS),
    clickPulseAt(frame, TIMINGS.clickLinimasaS),
    clickPulseAt(frame, TIMINGS.clickExpenseTabS),
    clickPulseAt(frame, TIMINGS.clickSaveBtnS),
    clickPulseAt(frame, TIMINGS.clickThemeToggleS),
    clickPulseAt(frame, TIMINGS.tapMobileFabS),
    clickPulseAt(frame, TIMINGS.clickOpenSiteS)
  );

  // Station 2A: Click 3D Kal card (browser at left=2440, top=424; Kal card center ≈ 2440+800=3240, 424+314=738)
  if (frame >= secToFrame(5.80) && frame < secToFrame(7.20)) {
    const move = progressBetween(frame, secToFrame(5.85), 14, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(6.95), 7, EASE.inOut);
    return {
      x: interpolate(move, [0, 1], [3440, 3240], CLAMP),
      y: interpolate(move, [0, 1], [860, 742], CLAMP),
      opacity: Math.min(progressBetween(frame, secToFrame(5.80), 6), fadeOut),
      clickProgress,
    };
  }

  // Station 2B: Click "Lari sore" Linimasa item (browser at left=2440, top=424; Lari sore at top:468 -> y=892+29=921)
  if (frame >= secToFrame(8.45) && frame < secToFrame(9.50)) {
    const move = progressBetween(frame, secToFrame(8.50), 12, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(9.28), 6, EASE.inOut);
    return {
      x: interpolate(move, [0, 1], [3010, 2860], CLAMP),
      y: interpolate(move, [0, 1], [1030, 922], CLAMP),
      opacity: Math.min(progressBetween(frame, secToFrame(8.45), 6), fadeOut),
      clickProgress,
    };
  }

  // Station 3: Click Pengeluaran tab (5030, 594) -> Input -> Click Simpan (5488, 758)
  if (frame >= secToFrame(10.55) && frame < secToFrame(14.40)) {
    const toTab = progressBetween(frame, secToFrame(10.58), 10, EASE.smooth);
    const toInput = progressBetween(frame, secToFrame(11.10), 8, EASE.smooth);
    const toSave = progressBetween(frame, secToFrame(13.10), 11, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(14.10), 8, EASE.inOut);

    let x = interpolate(toTab, [0, 1], [5220, 5032], CLAMP);
    let y = interpolate(toTab, [0, 1], [670, 594], CLAMP);

    if (frame >= secToFrame(11.10) && frame < secToFrame(13.10)) {
      x = interpolate(toInput, [0, 1], [5032, 5280], CLAMP);
      y = interpolate(toInput, [0, 1], [594, 676], CLAMP);
    } else if (frame >= secToFrame(13.10)) {
      x = interpolate(toSave, [0, 1], [5280, 5488], CLAMP);
      y = interpolate(toSave, [0, 1], [676, 758], CLAMP);
    }

    return {
      x,
      y,
      opacity: Math.min(progressBetween(frame, secToFrame(10.55), 6), fadeOut),
      clickProgress,
    };
  }

  // Station 4A: Click Moon Dark-Mode toggle (Desktop left=4000, top=1850; Moon btn at right=60, top=10 -> x=4852, y=1876)
  if (frame >= secToFrame(16.45) && frame < secToFrame(17.85)) {
    const move = progressBetween(frame, secToFrame(16.50), 14, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(17.55), 8, EASE.inOut);
    return {
      x: interpolate(move, [0, 1], [4680, 4852], CLAMP),
      y: interpolate(move, [0, 1], [2020, 1876], CLAMP),
      opacity: Math.min(progressBetween(frame, secToFrame(16.45), 6), fadeOut),
      clickProgress,
    };
  }

  // Station 4B: Tap Mobile + FAB (Mobile left=4968, top=1850, w=282, h=580 -> + button at x=5109, y=2390)
  if (frame >= secToFrame(19.95) && frame < secToFrame(21.35)) {
    const move = progressBetween(frame, secToFrame(20.00), 12, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(21.05), 8, EASE.inOut);
    return {
      x: interpolate(move, [0, 1], [5230, 5109], CLAMP),
      y: interpolate(move, [0, 1], [2240, 2390], CLAMP),
      opacity: Math.min(progressBetween(frame, secToFrame(19.95), 6), fadeOut),
      clickProgress,
    };
  }

  // Station 5: Click "Buka .kala" button on Finale URL bar (center=1800 -> btn center ≈ 2116, y=2318)
  if (frame >= secToFrame(25.45) && frame < secToFrame(26.85)) {
    const move = progressBetween(frame, secToFrame(25.48), 10, EASE.smooth);
    const fadeOut = 1 - progressBetween(frame, secToFrame(26.55), 8, EASE.inOut);
    return {
      x: interpolate(move, [0, 1], [1980, 2116], CLAMP),
      y: interpolate(move, [0, 1], [2410, 2318], CLAMP),
      opacity: Math.min(progressBetween(frame, secToFrame(25.45), 6), fadeOut),
      clickProgress,
    };
  }

  return { x: 0, y: 0, opacity: 0, clickProgress: 0 };
}

export const KalaIntroVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const camEase = Easing.inOut(Easing.cubic);

  const fx = interpolate(frame, CAM_T, CAM_FX, { easing: camEase, ...CLAMP });
  const fy = interpolate(frame, CAM_T, CAM_FY, { easing: camEase, ...CLAMP });
  const z = interpolate(frame, CAM_T, CAM_Z, { easing: camEase, ...CLAMP });

  // Station 1 animations
  const impactF = secToFrame(TIMINGS.wordmarkImpactS);
  const logoRingP = progressBetween(frame, impactF, 24, EASE.smooth);
  const logoRingOp = frame >= impactF ? (1 - logoRingP) * 0.45 : 0;
  const subReveal = progressBetween(frame, impactF, 18, EASE.smooth);

  const modulePills = [
    { label: 'Keuangan', bg: '#D9F7E4', border: '#97E5B4', ink: '#124B29', dot: '#189A4E' },
    { label: 'Olahraga', bg: '#FFE3D6', border: '#FBB193', ink: '#852710', dot: '#E3532B' },
    { label: 'Kebiasaan', bg: '#FEF1C3', border: '#FAD564', ink: '#6D4604', dot: '#D98A08' },
    { label: 'Bacaan', bg: '#E0E7FF', border: '#A9BAFE', ink: '#24307A', dot: '#4F46E5' },
    { label: 'Agenda', bg: '#DCF2FE', border: '#8FD4FA', ink: '#0F4B6B', dot: '#0C8AC9' },
    { label: 'Catatan', bg: '#F3E4FF', border: '#D9B0FC', ink: '#5A1E7D', dot: '#9333EA' },
  ];

  // Station 2 interactive states
  const kalBubbleScale = spring({
    frame: Math.max(0, frame - secToFrame(TIMINGS.kalBubblePopS)),
    fps: FPS,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });
  const kalBubbleVisible = frame >= secToFrame(TIMINGS.kalBubblePopS);
  const kalClickScale = buttonRecoilAt(frame, TIMINGS.clickKalS);
  const expenseHighlight1 = progressBetween(frame, secToFrame(TIMINGS.expenseTickS[0]), 10, EASE.smooth);
  const expenseHighlight2 = progressBetween(frame, secToFrame(TIMINGS.expenseTickS[1]), 10, EASE.smooth);
  const linimasaClicked = frame >= secToFrame(TIMINGS.clickLinimasaS);

  // Station 3 interactive states
  const keyNScale = buttonRecoilAt(frame, TIMINGS.pressKeyNS);
  const keyNPressed = frame >= secToFrame(TIMINGS.pressKeyNS);
  const tabSelected = frame >= secToFrame(TIMINGS.clickExpenseTabS);
  const quickTypedCount = typedLengthAt(
    frame,
    TIMINGS.quickTypingText,
    TIMINGS.quickTypingStartS,
    TIMINGS.quickTypingEndS
  );
  const quickTyped = TIMINGS.quickTypingText.slice(0, quickTypedCount);
  const quickCaretOn =
    frame >= secToFrame(TIMINGS.quickTypingStartS) - 8 &&
    frame <= secToFrame(TIMINGS.quickTypingEndS) + 12 &&
    Math.floor(frame / 8) % 2 === 0;
  const saveBtnScale = buttonRecoilAt(frame, TIMINGS.clickSaveBtnS);
  const undoToastP = spring({
    frame: Math.max(0, frame - secToFrame(TIMINGS.undoToastPopS)),
    fps: FPS,
    config: { damping: 18, stiffness: 200, mass: 0.75 },
  });
  const undoVisible = frame >= secToFrame(TIMINGS.undoToastPopS);
  const balanceTickP = progressBetween(frame, secToFrame(TIMINGS.balanceTickS[0]), 14, EASE.smooth);
  const liveTotalRp = Math.round(interpolate(balanceTickP, [0, 1], [45000, 80000], CLAMP));
  const formattedTotalRp = `Rp${liveTotalRp.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

  // Station 4 interactive states
  const darkWipeP = progressBetween(
    frame,
    secToFrame(TIMINGS.clickThemeToggleS),
    secToFrame(TIMINGS.darkWipeDurationS),
    EASE.smooth
  );
  const themeBtnScale = buttonRecoilAt(frame, TIMINGS.clickThemeToggleS);
  const fabTapped = frame >= secToFrame(TIMINGS.tapMobileFabS);
  const fabTapScale = buttonRecoilAt(frame, TIMINGS.tapMobileFabS);

  const featureCards = [
    {
      title: 'Offline-First Sync',
      desc: 'Tersimpan instan di IndexedDB & sinkron otomatis ke Neon Postgres.',
      bg: '#D9F7E4',
      border: '#97E5B4',
      ink: '#124B29',
      dot: '#189A4E',
      at: TIMINGS.featureCardsS[0],
    },
    {
      title: 'Brankas AES-256-GCM',
      desc: 'Informasi penting terenkripsi ujung-ke-ujung langsung di perangkat.',
      bg: '#E0E7FF',
      border: '#A9BAFE',
      ink: '#24307A',
      dot: '#4F46E5',
      at: TIMINGS.featureCardsS[1],
    },
    {
      title: 'Siklus & Vitalitas',
      desc: 'Modul kesehatan opsional (Perempuan & Laki-laki), aktif via Pengaturan.',
      bg: '#FDE5EE',
      border: '#F8AEC8',
      ink: '#7F1D42',
      dot: '#D83B72',
      at: TIMINGS.featureCardsS[2],
    },
  ];

  // Station 5 Finale states
  const stackChips = [
    { label: 'React 19 + Vite PWA', bg: '#E0E7FF', border: '#A9BAFE', ink: '#24307A' },
    { label: 'Three.js + GSAP + Lenis', bg: '#FFE3D6', border: '#FBB193', ink: '#852710' },
    { label: 'Neon Lakebase Postgres', bg: '#D9F7E4', border: '#97E5B4', ink: '#124B29' },
    { label: 'Vercel Fluid Compute', bg: '#F3E4FF', border: '#D9B0FC', ink: '#5A1E7D' },
  ];
  const urlTypedCount = typedLengthAt(
    frame,
    TIMINGS.urlText,
    TIMINGS.urlTypingStartS,
    TIMINGS.urlTypingEndS
  );
  const urlTyped = TIMINGS.urlText.slice(0, urlTypedCount);
  const urlCaretOn =
    frame >= secToFrame(TIMINGS.urlTypingStartS) - 6 &&
    frame <= secToFrame(TIMINGS.urlTypingEndS) + 12 &&
    Math.floor(frame / 8) % 2 === 0;
  const openBtnScale = buttonRecoilAt(frame, TIMINGS.clickOpenSiteS);
  const openedState = frame >= secToFrame(TIMINGS.clickOpenSiteS);

  const cursor = getWorldCursorState(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER_BG, overflow: 'hidden' }}>
      <Audio src={staticFile('kala-cinema-mix.mp3')} />

      {/* ====================================================================
          CONTINUOUS 6000x3000 EDITORIAL WORLD DRIVEN BY SHARED CAMERA RIG
         ==================================================================== */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: WORLD_W,
          height: WORLD_H,
          backgroundColor: PAPER_BG,
          backgroundImage: 'radial-gradient(rgba(34,31,59,0.085) 1.5px, transparent 1.5px)',
          backgroundSize: '38px 38px',
          transform: `translate(${VIEW_W / 2 - fx}px, ${VIEW_H / 2 - fy}px) scale(${z})`,
          transformOrigin: `${fx}px ${fy}px`,
        }}
      >
        {/* Connected Editorial Dotted Timeline Rails linking all 5 stations */}
        <svg
          width={WORLD_W}
          height={WORLD_H}
          viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          <path
            d={`M ${S1.x} ${S1.y} L ${S2.x} ${S2.y} L ${S3.x} ${S3.y} C ${S3.x + 220} ${S3.y} ${S3.x + 180} 1400 ${S4.x} ${S4.y} L ${S5.x} ${S5.y}`}
            fill="none"
            stroke="rgba(34,31,59,0.16)"
            strokeWidth="3"
            strokeDasharray="10 10"
          />
          {[
            { x: 2000, y: 740, color: '#189A4E' },
            { x: 4000, y: 740, color: '#E3532B' },
            { x: 4920, y: 1440, color: '#4F46E5' },
            { x: 3200, y: 2140, color: '#D83B72' },
          ].map((pt) => (
            <g key={`${pt.x}-${pt.y}`}>
              <circle cx={pt.x} cy={pt.y} r="14" fill="#FFFFFF" stroke={pt.color} strokeWidth="3.5" />
              <circle cx={pt.x} cy={pt.y} r="5.5" fill={pt.color} />
            </g>
          ))}
        </svg>

        {/* ==================================================================
            STATION 1 (x: 1000, y: 740) — OFFICIAL .kala LOGO & LIVING KAL
           ================================================================== */}
        <div
          style={{
            position: 'absolute',
            left: S1.x - 600,
            top: S1.y - 245,
            width: 1200,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 110,
              width: 340,
              height: 340,
              marginLeft: -170,
              marginTop: -170,
              borderRadius: '50%',
              border: `3px solid ${PRIMARY}`,
              transform: `scale(${0.65 + logoRingP * 1.45})`,
              opacity: logoRingOp,
            }}
          />

          <KalaBrandLockup frame={frame} iconSize={138} fontSize={106} />

          <div
            style={{
              marginTop: 28,
              fontFamily: FONT_SANS,
              fontSize: 28,
              fontWeight: 500,
              color: SECONDARY,
              textAlign: 'center',
              maxWidth: 960,
              opacity: 0.25 + subReveal * 0.75,
              transform: `translateY(${(1 - subReveal) * 14}px)`,
            }}
          >
            Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa.
          </div>

          <div
            style={{
              marginTop: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              flexWrap: 'nowrap',
            }}
          >
            {modulePills.map((pill, idx) => {
              const pF = secToFrame(TIMINGS.modulePillsS[idx]);
              const sp = spring({
                frame: Math.max(0, frame - pF),
                fps: FPS,
                config: { damping: 16, stiffness: 220, mass: 0.65 },
              });
              const shown = frame >= pF;
              return (
                <div
                  key={pill.label}
                  style={{
                    backgroundColor: pill.bg,
                    border: `2px solid ${pill.border}`,
                    color: pill.ink,
                    padding: '11px 20px',
                    borderRadius: 15,
                    fontFamily: FONT_SANS,
                    fontSize: 19,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    opacity: shown ? Math.min(1, sp * 1.2) : 0,
                    transform: `translateY(${shown ? (1 - sp) * 18 : 18}px) scale(${shown ? 0.9 + sp * 0.1 : 0.9})`,
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      backgroundColor: pill.dot,
                      flexShrink: 0,
                    }}
                  />
                  <span>{pill.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ==================================================================
            STATION 2 (x: 3000, y: 740) — REAL COLORFUL DESKTOP DASHBOARD
           ================================================================== */}
        <div
          style={{
            position: 'absolute',
            left: S2.x - 560,
            top: S2.y - 430,
            width: 1120,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 18 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 600, color: PRIMARY }}>
                01 · BERANDA &amp; LINIMASA
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 36,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: '-0.025em',
                  marginTop: 4,
                }}
              >
                Satu ruang penuh warna untuk seluruh harimu
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 14px',
                borderRadius: 12,
                backgroundColor: '#FFF1E0',
                border: '1.5px solid #FDCFA0',
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 600,
                color: '#7D3909',
              }}
            >
              <span>3D Three.js Kal · GSAP + Lenis</span>
            </div>
          </div>

          <div
            style={{
              width: 1120,
              borderRadius: 24,
              backgroundColor: '#FFFFFF',
              border: '2px solid rgba(34,31,59,0.14)',
              boxShadow: '0 24px 60px rgba(34,31,59,0.11)',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {/* Browser Bar (42px height -> screenshot starts at y = 310 + 72 + 42 = 424) */}
            <div
              style={{
                height: 42,
                backgroundColor: '#F4EFE6',
                borderBottom: '1px solid rgba(34,31,59,0.09)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 18px',
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#F87171' }} />
                <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FBBF24' }} />
                <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#34D399' }} />
              </div>
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 13,
                  color: MUTED,
                  backgroundColor: '#FFFFFF',
                  padding: '4px 16px',
                  borderRadius: 8,
                  border: '1px solid rgba(34,31,59,0.08)',
                }}
              >
                kala-sigma-livid.vercel.app
              </div>
              <div style={{ width: 46 }} />
            </div>

            <div style={{ position: 'relative', width: 1120, height: 700 }}>
              <Img
                src={staticFile('shots/desktop-light.png')}
                style={{ width: 1120, height: 700, objectFit: 'cover', display: 'block' }}
              />

              {/* Interactive Click Halo on 3D Kal Card */}
              <div
                style={{
                  position: 'absolute',
                  left: 724,
                  top: 256,
                  width: 360,
                  height: 116,
                  borderRadius: 16,
                  border: kalBubbleVisible ? `2.5px solid ${PRIMARY}` : '2.5px solid transparent',
                  transform: `scale(${kalClickScale})`,
                  pointerEvents: 'none',
                }}
              />

              {/* Speech Callout Popping Cleanly Above 3D Kal */}
              {kalBubbleVisible && (
                <div
                  style={{
                    position: 'absolute',
                    left: 742,
                    top: 214,
                    backgroundColor: INK,
                    color: '#FAF8F4',
                    padding: '9px 16px',
                    borderRadius: 13,
                    fontFamily: FONT_SANS,
                    fontSize: 14,
                    fontWeight: 600,
                    boxShadow: '0 12px 26px rgba(34,31,59,0.22)',
                    transform: `scale(${kalBubbleScale})`,
                    transformOrigin: '30% 100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#4AD685' }} />
                  <span>Halo! 9 momen tercatat hari ini</span>
                </div>
              )}

              {/* Highlight Frame on Pengeluaran Bars */}
              {expenseHighlight1 > 0.01 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 222,
                    top: 256,
                    width: 486,
                    height: 138,
                    borderRadius: 16,
                    border: `2.5px solid ${expenseHighlight2 > 0.5 ? '#0C8AC9' : '#189A4E'}`,
                    opacity: Math.min(1, expenseHighlight1) * (linimasaClicked ? 0.35 : 0.9),
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Active Ring on "Lari sore" Linimasa Item (exact match to cursor y=922) */}
              {linimasaClicked && (
                <div
                  style={{
                    position: 'absolute',
                    left: 274,
                    top: 468,
                    width: 420,
                    height: 58,
                    borderRadius: 12,
                    border: '2.5px solid #E3532B',
                    backgroundColor: 'rgba(227,83,43,0.06)',
                    pointerEvents: 'none',
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {/* ==================================================================
            STATION 3 (x: 5000, y: 740) — INTERACTIVE CATAT CEPAT LIVE POV
           ================================================================== */}
        <div
          style={{
            position: 'absolute',
            left: S3.x - 600,
            top: S3.y - 310,
            width: 1200,
            display: 'flex',
            alignItems: 'center',
            gap: 48,
          }}
        >
          <div style={{ width: 492, display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 600, color: '#E3532B' }}>
                02 · CATAT CEPAT &amp; KARAKTER HIDUP
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 42,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: '-0.025em',
                  lineHeight: 1.12,
                  marginTop: 8,
                }}
              >
                Catat apa saja dalam 10 detik.
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 19,
                  color: SECONDARY,
                  lineHeight: 1.5,
                  marginTop: 12,
                }}
              >
                Tekan pintasan keyboard, ketik singkat, tersimpan instan di perangkat dengan tombol Urungkan.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 16px',
                  borderRadius: 16,
                  backgroundColor: '#FFFFFF',
                  border: `2px solid ${keyNPressed ? PRIMARY : 'rgba(34,31,59,0.14)'}`,
                  transform: `scale(${keyNScale})`,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    backgroundColor: keyNPressed ? PRIMARY : '#F4EFE6',
                    color: keyNPressed ? '#FFFFFF' : INK,
                    border: '1.5px solid rgba(34,31,59,0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: FONT_MONO,
                    fontSize: 18,
                    fontWeight: 700,
                  }}
                >
                  N
                </div>
                <span style={{ fontFamily: FONT_SANS, fontSize: 15, fontWeight: 600, color: INK }}>
                  Pintasan Catat Cepat
                </span>
              </div>

              <div
                style={{
                  padding: '10px 16px',
                  borderRadius: 16,
                  backgroundColor: '#D9F7E4',
                  border: '2px solid #97E5B4',
                  color: '#124B29',
                }}
              >
                <div style={{ fontFamily: FONT_SANS, fontSize: 12, fontWeight: 600, opacity: 0.85 }}>
                  Pengeluaran hari ini
                </div>
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 20,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formattedTotalRp}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 14 }}>
              {[
                { label: 'Keuangan', bg: '#D9F7E4', border: '#97E5B4', ink: '#124B29', el: <WalletBuddyAnimated frame={frame} size={62} /> },
                { label: 'Olahraga', bg: '#FFE3D6', border: '#FBB193', ink: '#852710', el: <HeartBuddyAnimated frame={frame} size={58} /> },
                { label: 'Bacaan', bg: '#E0E7FF', border: '#A9BAFE', ink: '#24307A', el: <BookBuddyAnimated frame={frame} size={58} /> },
                { label: 'Kal 3D', bg: '#FFF1E0', border: '#FDCFA0', ink: '#7D3909', el: <KalVectorAnimated frame={frame} size={58} /> },
              ].map((b) => (
                <div
                  key={b.label}
                  style={{
                    width: 112,
                    height: 118,
                    borderRadius: 20,
                    backgroundColor: b.bg,
                    border: `2px solid ${b.border}`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  {b.el}
                  <span style={{ fontFamily: FONT_SANS, fontSize: 13, fontWeight: 700, color: b.ink }}>
                    {b.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ width: 660, position: 'relative' }}>
            <div
              style={{
                borderRadius: 26,
                backgroundColor: '#FFFFFF',
                border: '2px solid rgba(34,31,59,0.14)',
                boxShadow: '0 24px 60px rgba(34,31,59,0.1)',
                padding: 34,
                display: 'flex',
                flexDirection: 'column',
                gap: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: INK }}>
                    Catat cepat
                  </div>
                  <div style={{ fontFamily: FONT_SANS, fontSize: 14, color: MUTED, marginTop: 3 }}>
                    Tersimpan lokal ke IndexedDB meski tanpa internet
                  </div>
                </div>
                <div
                  style={{
                    padding: '6px 12px',
                    borderRadius: 10,
                    backgroundColor: '#F4EFE6',
                    border: '1px solid rgba(34,31,59,0.1)',
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    color: SECONDARY,
                  }}
                >
                  Tekan N
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['Pengeluaran', 'Pemasukan', 'Olahraga', 'Agenda', 'Catatan', 'Buku'].map((t, i) => {
                  const active = i === 0 && tabSelected;
                  return (
                    <div
                      key={t}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 12,
                        backgroundColor: active ? PRIMARY : '#F3EEE6',
                        color: active ? '#FFFFFF' : SECONDARY,
                        fontFamily: FONT_SANS,
                        fontSize: 14,
                        fontWeight: 600,
                      }}
                    >
                      {t}
                    </div>
                  );
                })}
              </div>

              <div>
                <div style={{ fontFamily: FONT_SANS, fontSize: 13, fontWeight: 600, color: SECONDARY, marginBottom: 8 }}>
                  Keterangan &amp; Nominal
                </div>
                <div
                  style={{
                    height: 68,
                    borderRadius: 16,
                    backgroundColor: '#FAF8F4',
                    border: `2.5px solid ${quickTyped.length > 0 ? PRIMARY : 'rgba(34,31,59,0.16)'}`,
                    padding: '0 20px',
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: FONT_SANS,
                    fontSize: 23,
                    fontWeight: 600,
                    color: INK,
                  }}
                >
                  <span>{quickTyped}</span>
                  {quickTyped.length === 0 && (
                    <span style={{ color: '#A19DB5', fontWeight: 400 }}>Contoh: Kopi &amp; makan siang Rp35.000</span>
                  )}
                  {quickCaretOn && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 2.5,
                        height: 28,
                        backgroundColor: PRIMARY,
                        marginLeft: 3,
                      }}
                    />
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 14, color: MUTED }}>
                  Kategori: Makanan · 31 Des 2026
                </div>
                <div
                  style={{
                    padding: '13px 32px',
                    borderRadius: 14,
                    backgroundColor: PRIMARY,
                    color: '#FFFFFF',
                    fontFamily: FONT_SANS,
                    fontSize: 17,
                    fontWeight: 700,
                    transform: `scale(${saveBtnScale})`,
                  }}
                >
                  Simpan
                </div>
              </div>
            </div>

            {undoVisible && (
              <div
                style={{
                  marginTop: 18,
                  borderRadius: 18,
                  backgroundColor: INK,
                  color: '#FAF8F4',
                  padding: '16px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  boxShadow: '0 16px 36px rgba(34,31,59,0.2)',
                  opacity: Math.min(1, undoToastP * 1.2),
                  transform: `translateY(${(1 - undoToastP) * 20}px) scale(${0.95 + undoToastP * 0.05})`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT_SANS, fontSize: 16, fontWeight: 600 }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: '#4AD685' }} />
                  <span>Pengeluaran Rp35.000 dicatat ke Linimasa</span>
                </div>
                <span
                  style={{
                    padding: '6px 14px',
                    borderRadius: 10,
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    fontFamily: FONT_SANS,
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Urungkan (5 dtk)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ==================================================================
            STATION 4 (x: 4600 -> 5085, y: 2140) — DARK MODE WIPE + MOBILE PWA
           ================================================================== */}
        <div
          style={{
            position: 'absolute',
            left: S4.x - 600,
            top: S4.y - 390,
            width: 1700,
          }}
        >
          {/* Separate aligned headers for 4A (Dark Mode) and 4B (Mobile & Opt-in Modules) so neither crops */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 40, marginBottom: 20 }}>
            <div style={{ width: 928, flexShrink: 0 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 600, color: '#0E9384' }}>
                03 · ADAPTIF &amp; MODE GELAP
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 34,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: '-0.025em',
                  marginTop: 4,
                }}
              >
                Nyaman di mode gelap, mulus dalam satu klik
              </div>
            </div>

            <div style={{ width: 680, flexShrink: 0 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 600, color: '#D83B72' }}>
                04 · MOBILE PWA &amp; MODUL PRIVAT
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 28,
                  fontWeight: 700,
                  color: INK,
                  letterSpacing: '-0.02em',
                  marginTop: 4,
                }}
              >
                Siap di ponsel, offline-first &amp; opsional
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
            {/* Desktop Light -> Dark Interactive Wipe Card (left=4000, top=1850, 928x580) */}
            <div
              style={{
                width: 928,
                height: 580,
                borderRadius: 24,
                overflow: 'hidden',
                border: '2px solid rgba(34,31,59,0.16)',
                boxShadow: '0 24px 60px rgba(34,31,59,0.13)',
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <Img
                src={staticFile('shots/desktop-light.png')}
                style={{ position: 'absolute', inset: 0, width: 928, height: 580, objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  clipPath: `inset(0 ${Math.max(0, (1 - darkWipeP) * 100)}% 0 0)`,
                }}
              >
                <Img
                  src={staticFile('shots/desktop-dark.png')}
                  style={{ width: 928, height: 580, objectFit: 'cover', display: 'block' }}
                />
              </div>

              {darkWipeP > 0.01 && darkWipeP < 0.99 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${darkWipeP * 100}%`,
                    width: 3,
                    backgroundColor: '#8B82F6',
                  }}
                />
              )}

              <div
                style={{
                  position: 'absolute',
                  right: 60,
                  top: 10,
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  border: `2px solid ${darkWipeP > 0.05 ? '#8B82F6' : PRIMARY}`,
                  transform: `scale(${themeBtnScale})`,
                  opacity: frame >= secToFrame(16.6) && frame <= secToFrame(17.9) ? 1 : 0,
                }}
              />
            </div>

            {/* Mobile PWA Phone Frame (left=4968, top=1850, 282x580) */}
            <div
              style={{
                width: 282,
                height: 580,
                borderRadius: 40,
                backgroundColor: '#1E1C28',
                padding: 11,
                border: '2px solid rgba(34,31,59,0.22)',
                boxShadow: '0 24px 56px rgba(34,31,59,0.16)',
                flexShrink: 0,
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 30,
                  overflow: 'hidden',
                  backgroundColor: PAPER_BG,
                  position: 'relative',
                }}
              >
                <Img
                  src={staticFile('shots/mobile-light.png')}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                {fabTapped && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: 18,
                      width: 44,
                      height: 44,
                      marginLeft: -22,
                      borderRadius: 12,
                      border: '2.5px solid #FFFFFF',
                      transform: `scale(${fabTapScale})`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* 3 Opt-in & Privacy Feature Cards Popping Staggered */}
            <div style={{ width: 370, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {featureCards.map((fc) => {
                const startF = secToFrame(fc.at);
                const sp = spring({
                  frame: Math.max(0, frame - startF),
                  fps: FPS,
                  config: { damping: 17, stiffness: 210, mass: 0.7 },
                });
                const visible = frame >= startF;
                return (
                  <div
                    key={fc.title}
                    style={{
                      borderRadius: 20,
                      backgroundColor: fc.bg,
                      border: `2px solid ${fc.border}`,
                      padding: '20px 22px',
                      color: fc.ink,
                      opacity: visible ? Math.min(1, sp * 1.2) : 0,
                      transform: `translateX(${visible ? (1 - sp) * 28 : 28}px) scale(${visible ? 0.94 + sp * 0.06 : 0.94})`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: fc.dot }} />
                      <span>{fc.title}</span>
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 14, lineHeight: 1.45, marginTop: 6, opacity: 0.9 }}>
                      {fc.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==================================================================
            STATION 5 (x: 1800, y: 2140) — GRAND FINALE LOGO + LIVE URL TYPING
           ================================================================== */}
        <div
          style={{
            position: 'absolute',
            left: S5.x - 560,
            top: S5.y - 260,
            width: 1120,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <KalaBrandLockup frame={frame} iconSize={132} fontSize={100} />

          <div
            style={{
              marginTop: 18,
              fontFamily: FONT_SANS,
              fontSize: 24,
              fontWeight: 500,
              color: SECONDARY,
            }}
          >
            Catat harimu dalam satu linimasa.
          </div>

          <div style={{ marginTop: 26, display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            {stackChips.map((chip, idx) => {
              const sF = secToFrame(TIMINGS.stackChipsS[idx]);
              const sp = spring({
                frame: Math.max(0, frame - sF),
                fps: FPS,
                config: { damping: 16, stiffness: 220, mass: 0.65 },
              });
              const shown = frame >= sF;
              return (
                <div
                  key={chip.label}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 12,
                    backgroundColor: chip.bg,
                    border: `1.5px solid ${chip.border}`,
                    color: chip.ink,
                    fontFamily: FONT_SANS,
                    fontSize: 15,
                    fontWeight: 600,
                    opacity: shown ? Math.min(1, sp * 1.2) : 0,
                    transform: `translateY(${shown ? (1 - sp) * 14 : 14}px)`,
                  }}
                >
                  {chip.label}
                </div>
              );
            })}
          </div>

          {/* Live URL Typing Browser Bar + Tactile CTA Button (y center = 2140 - 260 + 438 = 2318) */}
          <div
            style={{
              marginTop: 34,
              width: 820,
              height: 76,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: `2.5px solid ${openedState ? '#189A4E' : PRIMARY}`,
              boxShadow: '0 18px 44px rgba(34,31,59,0.09)',
              padding: '0 12px 0 26px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', fontFamily: FONT_MONO, fontSize: 24, fontWeight: 600 }}>
              <span style={{ color: MUTED }}>https://</span>
              <span style={{ color: INK }}>{urlTyped}</span>
              {urlCaretOn && (
                <span
                  style={{
                    display: 'inline-block',
                    width: 2.5,
                    height: 28,
                    backgroundColor: PRIMARY,
                    marginLeft: 3,
                  }}
                />
              )}
            </div>

            <div
              style={{
                padding: '13px 24px',
                borderRadius: 14,
                backgroundColor: openedState ? '#189A4E' : PRIMARY,
                color: '#FFFFFF',
                fontFamily: FONT_SANS,
                fontSize: 16,
                fontWeight: 700,
                transform: `scale(${openBtnScale})`,
                whiteSpace: 'nowrap',
              }}
            >
              {openedState ? 'Terbuka ✓' : 'Buka .kala →'}
            </div>
          </div>

          <div
            style={{
              marginTop: 22,
              fontFamily: FONT_MONO,
              fontSize: 15,
              color: MUTED,
            }}
          >
            Open-source Offline-First PWA · github.com/KingVolveyRAY/.kala
          </div>
        </div>

        {/* Single Unified World-Space Cursor Layer */}
        <WorldCursor
          x={cursor.x}
          y={cursor.y}
          opacity={cursor.opacity}
          clickProgress={cursor.clickProgress}
        />
      </div>
    </AbsoluteFill>
  );
};
