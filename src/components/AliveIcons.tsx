import type { CSSProperties } from 'react';

export type AliveNavId =
  | 'beranda'
  | 'keuangan'
  | 'kesehatan'
  | 'kalender'
  | 'agenda'
  | 'catatan'
  | 'kebiasaan'
  | 'buku'
  | 'info'
  | 'siklus'
  | 'vitalitas'
  | 'pengaturan';

interface AliveNavIconProps {
  id: AliveNavId;
  active?: boolean;
  size?: number;
}

/**
 * Hand-crafted Expressive Colorful Living Icons for .kala navigation.
 * Features bottom-center breathing, playful micro-faces, and smooth GPU-only hover/active reactions.
 */
export function AliveNavIcon({ id, active = false, size = 22 }: AliveNavIconProps) {
  const cls = `alive-nav-icon ${active ? 'is-active' : ''}`;

  switch (id) {
    case 'beranda':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          {/* Chimney puff */}
          <circle cx="20.5" cy="5.5" r="1.5" fill="#CBD5FF" className="alive-puff" />
          {/* Warm house body */}
          <path
            d="M5.5 13.5V22a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8.5"
            fill="#FFE08A"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Roof */}
          <path
            d="M3.5 14 14 5l10.5 9"
            fill="#FFA78C"
            stroke="#23213A"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Cozy glowing door */}
          <path
            d="M11.5 24v-5.2a2.5 2.5 0 0 1 5 0V24"
            fill="#574AE2"
            stroke="#23213A"
            strokeWidth="1.4"
          />
          {/* Tiny friendly eyes on the attic */}
          <g className="alive-blink">
            <circle cx="12.2" cy="12.2" r="0.95" fill="#23213A" />
            <circle cx="15.8" cy="12.2" r="0.95" fill="#23213A" />
          </g>
        </svg>
      );

    case 'keuangan':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          {/* Peeking golden coin */}
          <circle cx="18" cy="7.5" r="3.2" fill="#FFD966" stroke="#23213A" strokeWidth="1.4" className="alive-coin" />
          {/* Wallet body */}
          <rect x="4" y="8.5" width="20" height="14.5" rx="4" fill="#95E4B3" stroke="#23213A" strokeWidth="1.6" />
          {/* Clasp */}
          <rect x="17.5" y="13.5" width="7.2" height="4.8" rx="2.2" fill="#FFD966" stroke="#23213A" strokeWidth="1.4" />
          <circle cx="20.2" cy="15.9" r="1" fill="#23213A" />
          {/* Wallet eyes & smile */}
          <g className="alive-blink">
            <circle cx="9.2" cy="15" r="1.15" fill="#23213A" />
            <circle cx="13.8" cy="15" r="1.15" fill="#23213A" />
          </g>
          <path d="M10.4 17.7c.7.6 1.5.6 2.2 0" stroke="#23213A" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'kesehatan':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <path
            d="M14 23.5S4.5 17.6 4.5 11.2A5.3 5.3 0 0 1 14 7.8a5.3 5.3 0 0 1 9.5 3.4c0 6.4-9.5 12.3-9.5 12.3z"
            fill="#FFA088"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="alive-heartbeat"
          />
          <g className="alive-blink">
            <circle cx="11.4" cy="13.2" r="1.1" fill="#23213A" />
            <circle cx="16.6" cy="13.2" r="1.1" fill="#23213A" />
          </g>
          <path d="M12.7 15.8c.7.6 1.9.6 2.6 0" stroke="#23213A" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'kalender':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <rect x="4" y="6.5" width="20" height="17" rx="4" fill="#FFFFFF" stroke="#23213A" strokeWidth="1.6" />
          <path d="M4 10.5a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v1.5H4v-1.5z" fill="#8CD4FA" stroke="#23213A" strokeWidth="1.6" />
          <path d="M9.5 4.5v3.5M18.5 4.5v3.5" stroke="#23213A" strokeWidth="1.8" strokeLinecap="round" />
          <g className="alive-blink">
            <circle cx="11.2" cy="16.2" r="1.1" fill="#23213A" />
            <circle cx="16.8" cy="16.2" r="1.1" fill="#23213A" />
          </g>
          <path d="M12.8 18.8c.7.6 1.7.6 2.4 0" stroke="#4F46A5" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'agenda':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <circle cx="14" cy="15" r="9" fill="#8CD4FA" stroke="#23213A" strokeWidth="1.6" />
          <path d="M7.5 6.5 5 9M20.5 6.5 23 9" stroke="#23213A" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M14 10.5V15l3.2 2" stroke="#4F46A5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="alive-clockhand" />
          <circle cx="14" cy="15" r="1.3" fill="#23213A" />
        </svg>
      );

    case 'catatan':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <path
            d="M7 4.5h10.5L22 9v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15.5a2 2 0 0 1 2-2z"
            fill="#D9B2FA"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M17 4.5V9.5h5" fill="#FFFFFF" stroke="#23213A" strokeWidth="1.5" strokeLinejoin="round" />
          <g className="alive-blink">
            <circle cx="11" cy="14.5" r="1.05" fill="#23213A" />
            <circle cx="15.8" cy="14.5" r="1.05" fill="#23213A" />
          </g>
          <path d="M12.2 17.5c.7.6 1.7.6 2.4 0" stroke="#23213A" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'kebiasaan':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <rect x="4.5" y="4.5" width="19" height="19" rx="6" fill="#FFD966" stroke="#23213A" strokeWidth="1.6" />
          <path
            d="m9.5 14.5 3.2 3.2 6.2-6.8"
            stroke="#23213A"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="alive-check"
          />
        </svg>
      );

    case 'buku':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <path
            d="M6.5 5.5A2.5 2.5 0 0 1 9 3h12.5v18.5H9A2.5 2.5 0 0 0 6.5 24V5.5z"
            fill="#A6B9FF"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6.5 21.5h15v3H9a2.5 2.5 0 0 1-2.5-2.5v-.5z" fill="#FFFFFF" stroke="#23213A" strokeWidth="1.5" />
          <g className="alive-blink">
            <circle cx="12.2" cy="11.5" r="1.1" fill="#23213A" />
            <circle cx="16.8" cy="11.5" r="1.1" fill="#23213A" />
          </g>
          <path d="M13.3 14.2c.6.6 1.6.6 2.2 0" stroke="#23213A" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'info':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <path
            d="M14 3.8 22 7v6.8c0 5-3.4 8.7-8 10.4-4.6-1.7-8-5.4-8-10.4V7l8-3.2z"
            fill="#C5E8CD"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="10.2" y="13" width="7.6" height="5.8" rx="1.6" fill="#4F46A5" stroke="#23213A" strokeWidth="1.3" />
          <path d="M11.8 13v-1.8a2.2 2.2 0 0 1 4.4 0V13" stroke="#23213A" strokeWidth="1.4" />
        </svg>
      );

    case 'siklus':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          {/* Calm rose blossom droplet with tiny crescent highlight */}
          <path
            d="M14 4.2C14 4.2 6.5 12.2 6.5 17.5a7.5 7.5 0 0 0 15 0C21.5 12.2 14 4.2 14 4.2z"
            fill="#F8CBD6"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="alive-heartbeat"
          />
          <circle cx="21" cy="7.5" r="2" fill="#FFE4A1" stroke="#23213A" strokeWidth="1.2" className="alive-coin" />
          <g className="alive-blink">
            <circle cx="11.5" cy="17.2" r="1.1" fill="#23213A" />
            <circle cx="16.5" cy="17.2" r="1.1" fill="#23213A" />
          </g>
          <path d="M12.7 19.7c.7.6 1.9.6 2.6 0" stroke="#7A243B" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'vitalitas':
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          {/* Grounded emerald-teal energy badge */}
          <rect
            x="4.5"
            y="4.5"
            width="19"
            height="19"
            rx="6"
            fill="#BFE4DC"
            stroke="#23213A"
            strokeWidth="1.6"
          />
          <path
            d="M15.4 7.8 10 15h4.2l-1.4 5.2L18.2 13h-4.2l1.4-5.2z"
            fill="#FFE4A1"
            stroke="#23213A"
            strokeWidth="1.4"
            strokeLinejoin="round"
            className="alive-check"
          />
        </svg>
      );

    case 'pengaturan':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={cls} aria-hidden="true">
          <g className="alive-gear">
            <circle cx="14" cy="14" r="7.5" fill="#F2ECE2" stroke="#23213A" strokeWidth="1.6" strokeDasharray="3.5 2.2" />
            <circle cx="14" cy="14" r="3.2" fill="#CBD5FF" stroke="#23213A" strokeWidth="1.5" />
          </g>
        </svg>
      );
  }
}

export type CardBuddyKind = 'wallet' | 'heart' | 'book' | 'note' | 'agenda' | 'habit' | 'cycle' | 'vitality';

interface AliveCardBuddyProps {
  kind: CardBuddyKind;
  size?: number;
  style?: CSSProperties;
}

/**
 * Playful Living Card Characters (like the reference's smiling wallet, heart, and book)
 * 100% original .kala characters with idle breathing, blinking eyes, rosy cheeks, and hover bounce.
 */
export function AliveCardBuddy({ kind, size = 46, style }: AliveCardBuddyProps) {
  switch (kind) {
    case 'wallet':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 56 56"
          fill="none"
          className="alive-buddy shrink-0"
          style={style}
          aria-hidden="true"
        >
          {/* Peeking golden coin */}
          <g className="alive-coin-float">
            <circle cx="34" cy="13" r="7.5" fill="#FFE07D" stroke="#23213A" strokeWidth="2.2" />
            <path d="M34 9.8v6.4M32.2 11.4h3.2" stroke="#8C5B0A" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          {/* Main cute wallet body */}
          <rect x="6" y="16" width="40" height="30" rx="10" fill="#FFE8A3" stroke="#23213A" strokeWidth="2.3" />
          <path d="M12 22h24" stroke="#23213A" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.45" />
          {/* Side strap clasp */}
          <rect x="36" y="26" width="14" height="10" rx="5" fill="#C5E8CD" stroke="#23213A" strokeWidth="2.2" />
          <circle cx="41.5" cy="31" r="2.1" fill="#23213A" />
          {/* Living Face Group */}
          <g className="alive-face-bob">
            <g className="alive-blink">
              <circle cx="17.5" cy="31" r="2.6" fill="#23213A" />
              <circle cx="18.3" cy="30.2" r="0.9" fill="#FFFFFF" />
              <circle cx="28.5" cy="31" r="2.6" fill="#23213A" />
              <circle cx="29.3" cy="30.2" r="0.9" fill="#FFFFFF" />
            </g>
            <ellipse cx="14.2" cy="34.8" rx="2.4" ry="1.3" fill="#FF9E8A" opacity="0.8" />
            <ellipse cx="31.8" cy="34.8" rx="2.4" ry="1.3" fill="#FF9E8A" opacity="0.8" />
            <path d="M20.5 34.8c1.4 1.8 3.6 1.8 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'heart':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 56 56"
          fill="none"
          className="alive-buddy shrink-0"
          style={style}
          aria-hidden="true"
        >
          <g className="alive-heartbeat">
            <path
              d="M28 47S9 35.2 9 21.8C9 14.7 14.4 9.5 21 9.5c3.8 0 6.3 2 7 4.2.7-2.2 3.2-4.2 7-4.2 6.6 0 12 5.2 12 12.3C47 35.2 28 47 28 47z"
              fill="#FF9F8E"
              stroke="#23213A"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {/* Gloss highlight */}
            <path d="M16 18c1.2-2.2 3.2-3.3 5.2-3.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
            {/* Face */}
            <g className="alive-blink">
              <circle cx="22.5" cy="25.5" r="2.5" fill="#23213A" />
              <circle cx="23.2" cy="24.7" r="0.85" fill="#FFFFFF" />
              <circle cx="33.5" cy="25.5" r="2.5" fill="#23213A" />
              <circle cx="34.2" cy="24.7" r="0.85" fill="#FFFFFF" />
            </g>
            <ellipse cx="18.6" cy="29.4" rx="2.3" ry="1.3" fill="#FF6F61" opacity="0.55" />
            <ellipse cx="37.4" cy="29.4" rx="2.3" ry="1.3" fill="#FF6F61" opacity="0.55" />
            <path d="M25.5 29.8c1.3 1.7 3.7 1.7 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'book':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 56 56"
          fill="none"
          className="alive-buddy shrink-0"
          style={style}
          aria-hidden="true"
        >
          {/* Bookmark ribbon */}
          <path d="M35 8v10l3.2-2.5L41.4 18V8" fill="#FF9F8E" stroke="#23213A" strokeWidth="2" strokeLinejoin="round" />
          {/* Cover */}
          <path
            d="M11 13.5A5.5 5.5 0 0 1 16.5 8H44v34H16.5A5.5 5.5 0 0 0 11 47.5v-34z"
            fill="#A8BAFF"
            stroke="#23213A"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Pages bottom */}
          <path
            d="M11 42h33v6.5H16.5A5.5 5.5 0 0 1 11 43v-1z"
            fill="#FFFFFF"
            stroke="#23213A"
            strokeWidth="2.2"
          />
          {/* Cute eyes looking cheerfully */}
          <g className="alive-face-bob">
            <g className="alive-blink">
              <circle cx="22.8" cy="24.5" r="2.5" fill="#23213A" />
              <circle cx="23.6" cy="23.7" r="0.85" fill="#FFFFFF" />
              <circle cx="33.8" cy="24.5" r="2.5" fill="#23213A" />
              <circle cx="34.6" cy="23.7" r="0.85" fill="#FFFFFF" />
            </g>
            <ellipse cx="19" cy="28.3" rx="2.2" ry="1.2" fill="#FF9E8A" opacity="0.75" />
            <ellipse cx="37.6" cy="28.3" rx="2.2" ry="1.2" fill="#FF9E8A" opacity="0.75" />
            <path d="M25.8 28.5c1.3 1.7 3.7 1.7 5 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'note':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="alive-buddy shrink-0" style={style} aria-hidden="true">
          <path d="M10 8h20l8 8v22a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8z" fill="#DFB8F2" stroke="#23213A" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M30 8v8h8" fill="#FFFFFF" stroke="#23213A" strokeWidth="2.1" strokeLinejoin="round" />
          <g className="alive-blink">
            <circle cx="19" cy="24" r="2.1" fill="#23213A" />
            <circle cx="29" cy="24" r="2.1" fill="#23213A" />
          </g>
          <path d="M21.5 28c1.3 1.4 3.7 1.4 5 0" stroke="#23213A" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case 'agenda':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="alive-buddy shrink-0" style={style} aria-hidden="true">
          <circle cx="24" cy="26" r="15" fill="#A9DCF2" stroke="#23213A" strokeWidth="2.2" />
          <path d="M12 11 8 15M36 11l4 4" stroke="#23213A" strokeWidth="2.4" strokeLinecap="round" />
          <g className="alive-blink">
            <circle cx="19" cy="25" r="2.1" fill="#23213A" />
            <circle cx="29" cy="25" r="2.1" fill="#23213A" />
          </g>
          <path d="M21.5 29.5c1.3 1.4 3.7 1.4 5 0" stroke="#23213A" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case 'cycle':
      return (
        <svg width={size} height={size} viewBox="0 0 56 56" fill="none" className="alive-buddy shrink-0" style={style} aria-hidden="true">
          {/* Floating warm moon sparkle */}
          <circle cx="42" cy="13" r="4.5" fill="#FFE4A1" stroke="#23213A" strokeWidth="1.8" className="alive-coin-float" />
          {/* Blossom droplet */}
          <g className="alive-heartbeat">
            <path
              d="M27 8C27 8 11 23.2 11 33.5C11 42.3 18.2 49 27 49C35.8 49 43 42.3 43 33.5C43 23.2 27 8 27 8Z"
              fill="#F8BBD0"
              stroke="#23213A"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path d="M18.5 28c1.2-3 3.2-6 5.2-8.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
            <g className="alive-blink">
              <circle cx="21.8" cy="33.5" r="2.5" fill="#23213A" />
              <circle cx="22.6" cy="32.7" r="0.85" fill="#FFFFFF" />
              <circle cx="32.2" cy="33.5" r="2.5" fill="#23213A" />
              <circle cx="33" cy="32.7" r="0.85" fill="#FFFFFF" />
            </g>
            <ellipse cx="18.2" cy="37.2" rx="2.3" ry="1.2" fill="#E57399" opacity="0.65" />
            <ellipse cx="35.8" cy="37.2" rx="2.3" ry="1.2" fill="#E57399" opacity="0.65" />
            <path d="M24.6 37.6c1.3 1.6 3.5 1.6 4.8 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'vitality':
      return (
        <svg width={size} height={size} viewBox="0 0 56 56" fill="none" className="alive-buddy shrink-0" style={style} aria-hidden="true">
          {/* Floating energy spark */}
          <path
            d="M42 9l1.8 4.2L48 15l-4.2 1.8L42 21l-1.8-4.2L36 15l4.2-1.8L42 9z"
            fill="#FFE07D"
            stroke="#23213A"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="alive-coin-float"
          />
          {/* Rounded vitality shield body */}
          <rect x="8" y="13" width="36" height="34" rx="12" fill="#A9DFD4" stroke="#23213A" strokeWidth="2.3" />
          {/* Chest lightning crest */}
          <path d="M27.2 17.5 23.4 23h3l-1 4.2 3.8-5.5h-3l1-4.2z" fill="#FFE07D" stroke="#23213A" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Confident cheerful face */}
          <g className="alive-face-bob">
            <g className="alive-blink">
              <circle cx="20" cy="33" r="2.5" fill="#23213A" />
              <circle cx="20.8" cy="32.2" r="0.85" fill="#FFFFFF" />
              <circle cx="32" cy="33" r="2.5" fill="#23213A" />
              <circle cx="32.8" cy="32.2" r="0.85" fill="#FFFFFF" />
            </g>
            <ellipse cx="16.2" cy="36.6" rx="2.2" ry="1.2" fill="#4DB6AC" opacity="0.6" />
            <ellipse cx="35.8" cy="36.6" rx="2.2" ry="1.2" fill="#4DB6AC" opacity="0.6" />
            <path d="M23.2 36.8c1.5 1.8 4.1 1.8 5.6 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'habit':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className="alive-buddy shrink-0" style={style} aria-hidden="true">
          <rect x="8" y="8" width="32" height="32" rx="10" fill="#FFE08A" stroke="#23213A" strokeWidth="2.2" />
          <g className="alive-blink">
            <circle cx="19" cy="22" r="2.1" fill="#23213A" />
            <circle cx="29" cy="22" r="2.1" fill="#23213A" />
          </g>
          <path d="M20.5 27.5c1.8 1.9 5.2 1.9 7 0" stroke="#23213A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
