import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { ACTS, FPS, TIMINGS, secToFrame, typedLengthAt } from './beats';
import { EASE, fadeOutBetween, progressBetween } from './motion';
import {
  BookBuddyAnimated,
  HeartBuddyAnimated,
  KalVectorAnimated,
  WalletBuddyAnimated,
} from './components/KalaCharacters';

const FONT_SANS = '"Plus Jakarta Sans", "Segoe UI", -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

const PAPER_BG = '#FAF7F2';
const INK = '#23213A';
const MUTED = '#65627D';
const PRIMARY = '#4F46A5';
const DARK_BG = '#151412';
const DARK_SURFACE = '#1D1B18';

const CLAMP = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

const PaperGridBackdrop: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <AbsoluteFill
    style={{
      backgroundColor: dark ? DARK_BG : PAPER_BG,
      backgroundImage: dark
        ? 'radial-gradient(rgba(240,234,224,0.07) 1.5px, transparent 1.5px)'
        : 'radial-gradient(rgba(35,33,58,0.07) 1.5px, transparent 1.5px)',
      backgroundSize: '36px 36px',
    }}
  />
);

/* ============================================================================
   ACT 1 (0 - 120): Poster Frame 0 + Converging Pastel Modules + .kala Reveal
   ============================================================================ */
const Act1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const impactF = secToFrame(TIMINGS.brandImpactS);

  const heroScale = interpolate(frame, [0, impactF, impactF + 12], [0.96, 1.03, 1.0], {
    ...CLAMP,
    easing: EASE.smooth,
  });

  const ringProgress = progressBetween(frame, impactF, 26, EASE.smooth);
  const ringOpacity = frame >= impactF ? (1 - ringProgress) * 0.55 : 0;
  const ringScale = 0.65 + ringProgress * 1.45;

  const chromaOffset =
    frame >= impactF && frame < impactF + 5
      ? interpolate(frame, [impactF, impactF + 5], [5, 0], CLAMP)
      : 0;

  const subReveal = progressBetween(frame, 18, 22, EASE.smooth);
  const exitZoom = interpolate(frame, [104, 120], [1, 1.06], {
    ...CLAMP,
    easing: EASE.inOut,
  });
  const exitOp = fadeOutBetween(frame, 108, 12);

  const pills = [
    { label: 'Keuangan', bg: '#E6F5E9', border: '#C5E8CD', ink: '#1B4D2E', x: -490, y: -220 },
    { label: 'Olahraga', bg: '#FFEBE4', border: '#FFC9B8', ink: '#7F2F17', x: 470, y: -215 },
    { label: 'Bacaan', bg: '#E9EDFF', border: '#CBD5FF', ink: '#2A3678', x: -500, y: 255 },
    { label: 'Kebiasaan', bg: '#FDF4D7', border: '#FFE4A1', ink: '#6B4909', x: 490, y: 255 },
    { label: 'Agenda', bg: '#E6F4FB', border: '#C3E6F5', ink: '#174C63', x: -230, y: -310 },
    { label: 'Catatan', bg: '#F4E8FA', border: '#EBD3F5', ink: '#57296D', x: 230, y: -305 },
  ];

  return (
    <AbsoluteFill style={{ opacity: exitOp, transform: `scale(${exitZoom})` }}>
      <PaperGridBackdrop />

      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '46%',
          width: 460,
          height: 460,
          marginLeft: -230,
          marginTop: -230,
          borderRadius: '50%',
          border: `3px solid ${PRIMARY}`,
          opacity: ringOpacity,
          transform: `scale(${ringScale})`,
        }}
      />

      {pills.map((p, i) => {
        const pIn = progressBetween(frame, 4 + i * 3, 20, EASE.overshoot);
        const floatY = Math.sin(frame * 0.09 + i * 1.1) * 7;
        const tx = interpolate(pIn, [0, 1], [p.x * 1.22, p.x], CLAMP);
        const ty = interpolate(pIn, [0, 1], [p.y * 1.22, p.y], CLAMP) + floatY;
        return (
          <div
            key={p.label}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${0.86 + pIn * 0.14})`,
              opacity: 0.45 + pIn * 0.55,
              backgroundColor: p.bg,
              border: `2px solid ${p.border}`,
              color: p.ink,
              padding: '12px 24px',
              borderRadius: 18,
              fontFamily: FONT_SANS,
              fontSize: 22,
              fontWeight: 600,
              boxShadow: '0 8px 24px rgba(35,33,58,0.06)',
            }}
          >
            {p.label}
          </div>
        );
      })}

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${heroScale})`,
        }}
      >
        <div
          style={{
            width: 156,
            height: 156,
            borderRadius: 40,
            backgroundColor: '#FFFFFF',
            border: '2px solid rgba(35,33,58,0.1)',
            boxShadow: '0 18px 46px rgba(35,33,58,0.09)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
          }}
        >
          <KalVectorAnimated frame={frame} size={118} />
        </div>

        <div style={{ position: 'relative' }}>
          {chromaOffset > 0 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                fontFamily: FONT_SANS,
                fontSize: 108,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: '#4F46A5',
                opacity: 0.35,
                transform: `translateX(${chromaOffset}px)`,
              }}
            >
              .kala
            </div>
          )}
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 108,
              fontWeight: 600,
              letterSpacing: '-0.03em',
              color: INK,
              lineHeight: 1,
            }}
          >
            .kala
          </div>
        </div>

        <div
          style={{
            marginTop: 22,
            fontFamily: FONT_SANS,
            fontSize: 30,
            fontWeight: 500,
            color: MUTED,
            textAlign: 'center',
            maxWidth: 1120,
            opacity: subReveal,
            transform: `translateY(${(1 - subReveal) * 16}px)`,
          }}
        >
          Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ACT 2 (120 - 276): Real Desktop Dashboard Showcase + Safe-Zone Aligned Callouts
   ============================================================================ */
const Act2DesktopShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const enterP = progressBetween(frame, 0, 18, EASE.smooth);
  const exitOp = fadeOutBetween(frame, 144, 12);

  const camScale = interpolate(frame, [0, 156], [0.96, 1.025], {
    ...CLAMP,
    easing: EASE.smooth,
  });
  const camY = interpolate(enterP, [0, 1], [40, 0], CLAMP);

  const callouts = [
    { text: 'Karakter Hidup', startF: secToFrame(TIMINGS.act2PillsS[0] - TIMINGS.act2CutS), bg: '#E6F5E9', border: '#C5E8CD', ink: '#1B4D2E' },
    { text: 'Maskot 3D Kal', startF: secToFrame(TIMINGS.act2PillsS[1] - TIMINGS.act2CutS), bg: '#E9EDFF', border: '#CBD5FF', ink: '#2A3678' },
    { text: 'Linimasa per Jam', startF: secToFrame(TIMINGS.act2PillsS[2] - TIMINGS.act2CutS), bg: '#FFEBE4', border: '#FFC9B8', ink: '#7F2F17' },
  ];

  return (
    <AbsoluteFill style={{ opacity: exitOp }}>
      <PaperGridBackdrop />

      {/* Top Headline comfortably inside 16:9 safe zone */}
      <div
        style={{
          position: 'absolute',
          top: 84,
          left: 120,
          right: 120,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 24,
          opacity: enterP,
          transform: `translateY(${(1 - enterP) * 16}px)`,
        }}
      >
        <div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: PRIMARY, fontWeight: 500 }}>
            01 · BERANDA &amp; LINIMASA
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 38, fontWeight: 600, color: INK, letterSpacing: '-0.02em', marginTop: 4 }}>
            Satu ruang hangat untuk seluruh harimu
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          {callouts.map((c) => {
            const p = progressBetween(frame, c.startF, 14, EASE.overshoot);
            return (
              <div
                key={c.text}
                style={{
                  opacity: p,
                  transform: `translateY(${(1 - p) * 18}px) scale(${0.92 + p * 0.08})`,
                  backgroundColor: c.bg,
                  border: `2px solid ${c.border}`,
                  color: c.ink,
                  padding: '9px 16px',
                  borderRadius: 13,
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 600,
                }}
              >
                {c.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* Real Captured Desktop App Frame inside safe guides */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 204,
          width: 1280,
          transform: `translateX(-50%) translateY(${camY}px) scale(${camScale})`,
          borderRadius: 22,
          overflow: 'hidden',
          border: '2px solid rgba(35,33,58,0.12)',
          boxShadow: '0 28px 72px rgba(35,33,58,0.14)',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div
          style={{
            height: 32,
            backgroundColor: '#F4EFE6',
            borderBottom: '1px solid rgba(35,33,58,0.08)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 16px',
            gap: 8,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#E88363' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#E8BE5B' }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#5EC27B' }} />
          <span style={{ marginLeft: 12, fontFamily: FONT_MONO, fontSize: 13, color: MUTED }}>
            kala-sigma-livid.vercel.app
          </span>
        </div>
        <Img
          src={staticFile('shots/desktop-light.png')}
          style={{ width: '100%', display: 'block' }}
        />
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ACT 3 (276 - 432): Living Characters + Synced 1:1 Typing Quick Record
   ============================================================================ */
const Act3LivingQuickRecord: React.FC = () => {
  const frame = useCurrentFrame();
  const globalFrame = ACTS.act3Start + frame;
  const enterP = progressBetween(frame, 0, 16, EASE.smooth);
  const exitOp = fadeOutBetween(frame, 144, 12);

  const charCount = typedLengthAt(
    globalFrame,
    TIMINGS.quickTypingText,
    TIMINGS.quickTypingStartS,
    TIMINGS.quickTypingEndS
  );
  const visibleText = TIMINGS.quickTypingText.slice(0, charCount);
  const caretOn = Math.floor(frame / 10) % 2 === 0;

  const clickF = secToFrame(TIMINGS.quickClickSaveS - TIMINGS.act3CutS);
  const toastF = secToFrame(TIMINGS.quickToastS - TIMINGS.act3CutS);

  const btnScale =
    frame >= clickF && frame < clickF + 12
      ? interpolate(frame, [clickF, clickF + 4, clickF + 12], [1, 0.91, 1], CLAMP)
      : 1;

  const toastP = progressBetween(frame, toastF, 14, EASE.overshoot);

  const cursorP = progressBetween(frame, clickF - 20, 18, EASE.smooth);
  const cursorX = interpolate(cursorP, [0, 1], [320, 565], CLAMP);
  const cursorY = interpolate(cursorP, [0, 1], [270, 382], CLAMP);

  return (
    <AbsoluteFill style={{ opacity: exitOp }}>
      <PaperGridBackdrop />

      <div
        style={{
          position: 'absolute',
          inset: '86px 120px',
          display: 'grid',
          gridTemplateColumns: '1fr 1.12fr',
          gap: 58,
          alignItems: 'center',
        }}
      >
        <div style={{ opacity: enterP, transform: `translateX(${(1 - enterP) * -28}px)` }}>
          <div style={{ fontFamily: FONT_MONO, fontSize: 17, color: PRIMARY, fontWeight: 500 }}>
            02 · CATAT CEPAT &amp; KARAKTER HIDUP
          </div>
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 50,
              fontWeight: 600,
              color: INK,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              marginTop: 12,
            }}
          >
            Catat apa saja dalam 10 detik.
          </div>
          <p
            style={{
              fontFamily: FONT_SANS,
              fontSize: 23,
              color: MUTED,
              lineHeight: 1.5,
              marginTop: 16,
            }}
          >
            Ikon hidup yang merespons setiap aksimu, tersimpan instan di perangkat, lengkap dengan tombol Urungkan.
          </p>

          <div style={{ display: 'flex', gap: 16, marginTop: 32 }}>
            {[
              { bg: '#E6F5E9', border: '#C5E8CD', label: 'Keuangan', el: <WalletBuddyAnimated frame={frame} size={72} /> },
              { bg: '#FFEBE4', border: '#FFC9B8', label: 'Olahraga', el: <HeartBuddyAnimated frame={frame} size={70} /> },
              { bg: '#E9EDFF', border: '#CBD5FF', label: 'Bacaan', el: <BookBuddyAnimated frame={frame} size={70} /> },
              { bg: '#FDF4D7', border: '#FFE4A1', label: 'Kal 3D', el: <KalVectorAnimated frame={frame} size={72} /> },
            ].map((card, i) => {
              const p = progressBetween(frame, 8 + i * 4, 16, EASE.overshoot);
              return (
                <div
                  key={card.label}
                  style={{
                    flex: 1,
                    backgroundColor: card.bg,
                    border: `2px solid ${card.border}`,
                    borderRadius: 22,
                    padding: '18px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                    opacity: p,
                    transform: `translateY(${(1 - p) * 24}px) scale(${0.92 + p * 0.08})`,
                  }}
                >
                  {card.el}
                  <span style={{ fontFamily: FONT_SANS, fontSize: 16, fontWeight: 600, color: INK }}>
                    {card.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            opacity: enterP,
            transform: `translateY(${(1 - enterP) * 28}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 28,
              border: '2px solid rgba(35,33,58,0.12)',
              boxShadow: '0 28px 68px rgba(35,33,58,0.12)',
              padding: 36,
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <div>
                <div style={{ fontFamily: FONT_SANS, fontSize: 28, fontWeight: 600, color: INK }}>Catat cepat</div>
                <div style={{ fontFamily: FONT_SANS, fontSize: 16, color: MUTED, marginTop: 4 }}>
                  Tersimpan lokal ke IndexedDB meski tanpa internet
                </div>
              </div>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  padding: '6px 12px',
                  borderRadius: 10,
                  backgroundColor: '#F2ECE2',
                  color: INK,
                }}
              >
                Tekan N
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 26 }}>
              {['Pengeluaran', 'Pemasukan', 'Olahraga', 'Agenda', 'Catatan', 'Buku'].map((t, idx) => (
                <span
                  key={t}
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 16,
                    fontWeight: 600,
                    padding: '10px 16px',
                    borderRadius: 12,
                    backgroundColor: idx === 0 ? PRIMARY : '#F2ECE2',
                    color: idx === 0 ? '#FFFFFF' : '#55526B',
                  }}
                >
                  {t}
                </span>
              ))}
            </div>

            <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: FONT_SANS, fontSize: 15, color: MUTED, marginBottom: 8 }}>
                Keterangan &amp; Nominal
              </div>
              <div
                style={{
                  height: 68,
                  borderRadius: 16,
                  backgroundColor: '#FAF7F2',
                  border: `2px solid ${PRIMARY}`,
                  padding: '0 20px',
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: FONT_MONO,
                  fontSize: 26,
                  fontWeight: 500,
                  color: INK,
                }}
              >
                <span>{visibleText}</span>
                {caretOn && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 3,
                      height: 30,
                      backgroundColor: PRIMARY,
                      marginLeft: 3,
                    }}
                  />
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 16, color: MUTED }}>
                Makanan · 31 Des 2026
              </span>
              <div
                style={{
                  backgroundColor: PRIMARY,
                  color: '#FFFFFF',
                  padding: '14px 34px',
                  borderRadius: 14,
                  fontFamily: FONT_SANS,
                  fontSize: 19,
                  fontWeight: 600,
                  transform: `scale(${btnScale})`,
                }}
              >
                Simpan
              </div>
            </div>

            {frame >= clickF - 24 && frame <= clickF + 22 && (
              <svg
                width="34"
                height="34"
                viewBox="0 0 28 28"
                fill="none"
                style={{
                  position: 'absolute',
                  left: cursorX,
                  top: cursorY,
                  filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.22))',
                }}
              >
                <path
                  d="M6 4l16 10.5-7 1.8-3.8 6.7L6 4z"
                  fill="#23213A"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>

          <div
            style={{
              marginTop: 22,
              opacity: toastP,
              transform: `translateY(${(1 - toastP) * 20}px)`,
              backgroundColor: INK,
              color: '#FAF7F2',
              borderRadius: 18,
              padding: '16px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 16px 36px rgba(35,33,58,0.24)',
            }}
          >
            <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 500 }}>
              Pengeluaran Rp25.000 dicatat
            </span>
            <span
              style={{
                fontFamily: FONT_SANS,
                fontSize: 16,
                fontWeight: 600,
                padding: '7px 14px',
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.16)',
              }}
            >
              Urungkan
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ACT 4 (432 - 600): Adaptive Dark Mode + Installable Mobile PWA Showcase
   ============================================================================ */
const Act4DarkAndMobile: React.FC = () => {
  const frame = useCurrentFrame();
  const enterP = progressBetween(frame, 0, 18, EASE.smooth);
  const phoneP = progressBetween(frame, 14, 24, EASE.overshoot);
  const exitOp = fadeOutBetween(frame, 156, 12);

  const badges = [
    { label: 'Offline-First', startF: secToFrame(TIMINGS.act4BadgesS[0] - TIMINGS.act4CutS) },
    { label: 'Android PWA', startF: secToFrame(TIMINGS.act4BadgesS[1] - TIMINGS.act4CutS) },
    { label: 'Brankas AES-GCM', startF: secToFrame(TIMINGS.act4BadgesS[2] - TIMINGS.act4CutS) },
  ];

  return (
    <AbsoluteFill style={{ opacity: exitOp }}>
      <PaperGridBackdrop dark />

      {/* Header safely inside 16:9 safe guides */}
      <div
        style={{
          position: 'absolute',
          top: 84,
          left: 120,
          right: 120,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 24,
          opacity: enterP,
          transform: `translateY(${(1 - enterP) * 16}px)`,
        }}
      >
        <div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: '#867EE8', fontWeight: 500 }}>
            03 · ADAPTIF &amp; OFFLINE-FIRST
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 38, fontWeight: 600, color: '#F0EAE0', letterSpacing: '-0.02em', marginTop: 4 }}>
            Nyaman di mode gelap, siap dipasang di ponsel
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {badges.map((b) => {
            const p = progressBetween(frame, b.startF, 14, EASE.overshoot);
            return (
              <div
                key={b.label}
                style={{
                  opacity: p,
                  transform: `translateY(${(1 - p) * 16}px)`,
                  backgroundColor: DARK_SURFACE,
                  border: '1.5px solid rgba(240,234,224,0.16)',
                  color: '#F0EAE0',
                  padding: '9px 15px',
                  borderRadius: 13,
                  fontFamily: FONT_SANS,
                  fontSize: 15,
                  fontWeight: 500,
                }}
              >
                {b.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop Dark Screenshot */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 218,
          width: 1180,
          borderRadius: 22,
          overflow: 'hidden',
          border: '1.5px solid rgba(240,234,224,0.16)',
          boxShadow: '0 28px 72px rgba(0,0,0,0.45)',
          opacity: enterP,
          transform: `translateX(${(1 - enterP) * -32}px) scale(${0.985 + frame * 0.00012})`,
        }}
      >
        <Img src={staticFile('shots/desktop-dark.png')} style={{ width: '100%', display: 'block' }} />
      </div>

      {/* Mobile PWA Frame inside safe zone */}
      <div
        style={{
          position: 'absolute',
          right: 124,
          top: 214,
          width: 344,
          borderRadius: 38,
          overflow: 'hidden',
          border: '7px solid #2D2B3D',
          boxShadow: '0 32px 84px rgba(0,0,0,0.55)',
          backgroundColor: '#FAF7F2',
          opacity: phoneP,
          transform: `translateY(${(1 - phoneP) * 60 + Math.sin(frame * 0.07) * 4}px)`,
        }}
      >
        <Img src={staticFile('shots/mobile-light.png')} style={{ width: '100%', display: 'block' }} />
      </div>
    </AbsoluteFill>
  );
};

/* ============================================================================
   ACT 5 (600 - 780): Tech Stack & Live URL Finale
   ============================================================================ */
const Act5Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const globalFrame = ACTS.act5Start + frame;
  const enterP = progressBetween(frame, 0, 18, EASE.overshoot);
  const stackP = progressBetween(frame, 18, 18, EASE.smooth);

  const urlLen = typedLengthAt(
    globalFrame,
    TIMINGS.urlText,
    TIMINGS.urlTypingStartS,
    TIMINGS.urlTypingEndS
  );
  const visibleUrl = TIMINGS.urlText.slice(0, urlLen);
  const caretOn = Math.floor(frame / 10) % 2 === 0;

  const techChips = [
    { label: 'React 19 + Vite PWA', bg: '#E9EDFF', border: '#CBD5FF', ink: '#2A3678' },
    { label: 'Three.js + GSAP + Lenis', bg: '#FFEBE4', border: '#FFC9B8', ink: '#7F2F17' },
    { label: 'Neon Lakebase Postgres', bg: '#E6F5E9', border: '#C5E8CD', ink: '#1B4D2E' },
    { label: 'Vercel Fluid Compute', bg: '#F4E8FA', border: '#EBD3F5', ink: '#57296D' },
  ];

  return (
    <AbsoluteFill>
      <PaperGridBackdrop />

      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: enterP,
            transform: `scale(${0.9 + enterP * 0.1})`,
          }}
        >
          <div
            style={{
              width: 124,
              height: 124,
              borderRadius: 32,
              backgroundColor: '#FFFFFF',
              border: '2px solid rgba(35,33,58,0.1)',
              boxShadow: '0 16px 40px rgba(35,33,58,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KalVectorAnimated frame={frame} size={94} />
          </div>
          <div>
            <div style={{ fontFamily: FONT_SANS, fontSize: 84, fontWeight: 600, color: INK, letterSpacing: '-0.03em', lineHeight: 1 }}>
              .kala
            </div>
            <div style={{ fontFamily: FONT_SANS, fontSize: 24, color: MUTED, marginTop: 8 }}>
              Catat harimu dalam satu linimasa.
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 14,
            marginTop: 8,
            opacity: stackP,
            transform: `translateY(${(1 - stackP) * 16}px)`,
          }}
        >
          {techChips.map((chip) => (
            <div
              key={chip.label}
              style={{
                backgroundColor: chip.bg,
                border: `2px solid ${chip.border}`,
                color: chip.ink,
                padding: '12px 20px',
                borderRadius: 14,
                fontFamily: FONT_SANS,
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              {chip.label}
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 18,
            backgroundColor: '#FFFFFF',
            border: `2px solid ${PRIMARY}`,
            borderRadius: 20,
            padding: '18px 34px',
            minWidth: 640,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 16px 42px rgba(79,70,165,0.14)',
          }}
        >
          <span style={{ fontFamily: FONT_MONO, fontSize: 28, fontWeight: 500, color: PRIMARY }}>
            https://{visibleUrl}
          </span>
          {urlLen < TIMINGS.urlText.length && caretOn && (
            <span
              style={{
                display: 'inline-block',
                width: 3,
                height: 30,
                backgroundColor: PRIMARY,
                marginLeft: 3,
              }}
            />
          )}
        </div>

        <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: MUTED, marginTop: 4 }}>
          Open-source PWA · github.com/KingVolveyRAY/.kala
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const KalaIntroVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER_BG }}>
      <Audio src={staticFile('kala-cinema-mix.mp3')} />

      <Sequence from={ACTS.act1Start} durationInFrames={ACTS.act1End - ACTS.act1Start}>
        <Act1Hook />
      </Sequence>

      <Sequence from={ACTS.act2Start} durationInFrames={ACTS.act2End - ACTS.act2Start}>
        <Act2DesktopShowcase />
      </Sequence>

      <Sequence from={ACTS.act3Start} durationInFrames={ACTS.act3End - ACTS.act3Start}>
        <Act3LivingQuickRecord />
      </Sequence>

      <Sequence from={ACTS.act4Start} durationInFrames={ACTS.act4End - ACTS.act4Start}>
        <Act4DarkAndMobile />
      </Sequence>

      <Sequence from={ACTS.act5Start} durationInFrames={ACTS.act5End - ACTS.act5Start}>
        <Act5Finale />
      </Sequence>
    </AbsoluteFill>
  );
};

export { FPS };
