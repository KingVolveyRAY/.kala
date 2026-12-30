import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { LogIn, Moon, Plus, Search, Sun, X, LayoutGrid } from 'lucide-react';
import { KalMascot } from './KalMascot';
import { AliveNavIcon, type AliveNavId } from './AliveIcons';
import { NotificationsButton } from './NotificationsPanel';
import { PwaUpdateBanner, SyncStatusBadge } from './PwaUpdateBanner';
import type { QuickRecordType } from './QuickRecordModal';
import type { FeaturePreferences } from '@/lib/preferences';
import type { SyncStateSnapshot } from '@/lib/sync-engine';

const NAV_ITEMS: { to: string; label: string; iconId: AliveNavId; bg: string; border: string; dot: string }[] = [
  { to: '/', label: 'Beranda', iconId: 'beranda', bg: 'var(--mod-beranda-bg)', border: 'var(--mod-beranda-border)', dot: 'var(--mod-beranda-dot)' },
  { to: '/keuangan', label: 'Keuangan', iconId: 'keuangan', bg: 'var(--mod-keuangan-bg)', border: 'var(--mod-keuangan-border)', dot: 'var(--mod-keuangan-dot)' },
  { to: '/kesehatan', label: 'Kesehatan', iconId: 'kesehatan', bg: 'var(--mod-olahraga-bg)', border: 'var(--mod-olahraga-border)', dot: 'var(--mod-olahraga-dot)' },
  { to: '/kalender', label: 'Kalender', iconId: 'kalender', bg: 'var(--mod-agenda-bg)', border: 'var(--mod-agenda-border)', dot: 'var(--mod-agenda-dot)' },
  { to: '/agenda', label: 'Agenda', iconId: 'agenda', bg: 'var(--mod-agenda-bg)', border: 'var(--mod-agenda-border)', dot: 'var(--mod-agenda-dot)' },
  { to: '/catatan', label: 'Catatan', iconId: 'catatan', bg: 'var(--mod-catatan-bg)', border: 'var(--mod-catatan-border)', dot: 'var(--mod-catatan-dot)' },
  { to: '/kebiasaan', label: 'Kebiasaan', iconId: 'kebiasaan', bg: 'var(--mod-habit-bg)', border: 'var(--mod-habit-border)', dot: 'var(--mod-habit-dot)' },
  { to: '/buku', label: 'Buku', iconId: 'buku', bg: 'var(--mod-buku-bg)', border: 'var(--mod-buku-border)', dot: 'var(--mod-buku-dot)' },
  { to: '/info', label: 'Informasi penting', iconId: 'info', bg: 'var(--mod-info-bg)', border: 'var(--mod-info-border)', dot: 'var(--mod-info-dot)' },
];

const MORE_ITEMS: { to: string; label: string; iconId: AliveNavId; bg: string; border: string }[] = [
  { to: '/kalender', label: 'Kalender', iconId: 'kalender', bg: 'var(--mod-agenda-bg)', border: 'var(--mod-agenda-border)' },
  { to: '/agenda', label: 'Agenda', iconId: 'agenda', bg: 'var(--mod-agenda-bg)', border: 'var(--mod-agenda-border)' },
  { to: '/catatan', label: 'Catatan', iconId: 'catatan', bg: 'var(--mod-catatan-bg)', border: 'var(--mod-catatan-border)' },
  { to: '/kebiasaan', label: 'Kebiasaan', iconId: 'kebiasaan', bg: 'var(--mod-habit-bg)', border: 'var(--mod-habit-border)' },
  { to: '/buku', label: 'Buku', iconId: 'buku', bg: 'var(--mod-buku-bg)', border: 'var(--mod-buku-border)' },
  { to: '/info', label: 'Informasi penting', iconId: 'info', bg: 'var(--mod-info-bg)', border: 'var(--mod-info-border)' },
  { to: '/pengaturan', label: 'Pengaturan', iconId: 'pengaturan', bg: 'var(--raised)', border: 'var(--border)' },
];

interface AppShellProps {
  sync: SyncStateSnapshot;
  featurePrefs: FeaturePreferences;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenQuickRecord: (type?: QuickRecordType) => void;
  onOpenCommandPalette: () => void;
  children: ReactNode;
}

export function AppShell({
  sync,
  featurePrefs,
  isDark,
  onToggleTheme,
  onOpenQuickRecord,
  onOpenCommandPalette,
  children,
}: AppShellProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const specialItems: { to: string; label: string; iconId: AliveNavId; bg: string; border: string; dot: string }[] = [
    ...(featurePrefs.enableMenstrualCalendar
      ? [{ to: '/siklus', label: 'Kalender Siklus', iconId: 'siklus' as const, bg: 'var(--mod-siklus-bg)', border: 'var(--mod-siklus-border)', dot: 'var(--mod-siklus-dot)' }]
      : []),
    ...(featurePrefs.enableVitalityTracker
      ? [{ to: '/vitalitas', label: 'Vitalitas', iconId: 'vitalitas' as const, bg: 'var(--mod-vitalitas-bg)', border: 'var(--mod-vitalitas-border)', dot: 'var(--mod-vitalitas-dot)' }]
      : []),
  ];

  const visibleNavItems = [...NAV_ITEMS, ...specialItems];
  const visibleMoreItems = [...specialItems, ...MORE_ITEMS];

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (e.target as HTMLElement | null)?.isContentEditable;
      if (!isEditable && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onOpenQuickRecord();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenCommandPalette, onOpenQuickRecord]);

  const displayName = sync.user?.name || 'Teman .kala';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'K';

  return (
    <div className="app-root-clip flex min-h-dvh" style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}>
      <PwaUpdateBanner />

      {/* Desktop (>= 1024px) & Tablet (768-1023px icon rail) Sidebar */}
      <aside
        aria-label="Navigasi utama"
        className="hidden md:flex md:w-[76px] lg:w-[252px] shrink-0 flex-col justify-between border-r sticky top-0 h-dvh p-3 lg:p-4"
        style={{ backgroundColor: 'var(--sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-4">
          {/* Brand with Living Kal Mascot */}
          <Link
            to="/"
            className="group flex items-center justify-center lg:justify-start gap-2.5 px-1.5 py-1 rounded-xl"
          >
            <KalMascot size={30} className="alive-nav-icon" />
            <span className="hidden lg:inline text-lg font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              .kala
            </span>
          </Link>

          {/* Primary Quick Record Button (Motion tactile spring, no transition-all) */}
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={() => onOpenQuickRecord()}
            className="w-full h-11 rounded-xl px-3 flex items-center justify-center lg:justify-between gap-2 text-sm font-medium cursor-pointer transition-[background-color,box-shadow] duration-200"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
              boxShadow: 'var(--shadow-sm)',
            }}
            aria-label="Catat aktivitas baru"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
              <span className="hidden lg:inline">Catat</span>
            </span>
            <kbd
              className="hidden lg:inline-block text-[11px] font-mono-num px-1.5 py-0.5 rounded"
              style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
            >
              N
            </kbd>
          </motion.button>

          {/* Animated Colorful Living Navigation Links */}
          <nav className="space-y-1">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                title={item.label}
                className="group relative flex items-center justify-center lg:justify-start gap-2.5 h-10 px-2.5 rounded-xl text-sm transition-colors duration-150"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="kala-nav-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-xl border"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border-strong)',
                          boxShadow: 'var(--shadow-sm)',
                        }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5 min-w-0 w-full">
                      <span
                        className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-150"
                        style={{
                          backgroundColor: item.bg,
                          borderColor: isActive ? item.border : 'transparent',
                          opacity: isActive ? 1 : 0.9,
                        }}
                      >
                        <AliveNavIcon id={item.iconId} active={isActive} size={19} />
                      </span>
                      <span
                        className="hidden lg:inline truncate flex-1"
                        style={{
                          color: isActive ? 'var(--ink)' : 'var(--secondary)',
                          fontWeight: isActive ? 600 : 500,
                        }}
                      >
                        {item.label}
                      </span>
                      {isActive && (
                        <span
                          className="hidden lg:block w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.dot }}
                        />
                      )}
                    </span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--border)' }}>
          {sync.mode === 'preview' ? (
            <Link
              to="/masuk"
              className="kala-interactive flex items-center justify-center lg:justify-between gap-2 px-2.5 h-10 rounded-xl text-xs border"
              style={{
                backgroundColor: 'var(--raised)',
                borderColor: 'var(--border)',
                color: 'var(--secondary)',
              }}
              title="Mode pratinjau — Masuk akun"
            >
              <span className="hidden lg:inline truncate">Mode pratinjau</span>
              <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--primary)' }}>
                <LogIn className="w-4 h-4 lg:w-3.5 lg:h-3.5" strokeWidth={1.6} />
                <span className="hidden lg:inline">Masuk</span>
              </span>
            </Link>
          ) : (
            <Link
              to="/pengaturan"
              className="kala-interactive flex items-center justify-center lg:justify-start gap-2.5 px-2.5 h-10 rounded-xl text-xs"
              style={{ backgroundColor: 'var(--raised)', color: 'var(--ink)' }}
              title={displayName}
            >
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium shrink-0"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                {initial}
              </span>
              <span className="hidden lg:inline truncate font-medium">{displayName}</span>
            </Link>
          )}

          <NavLink
            to="/pengaturan"
            title="Pengaturan"
            className="group relative flex items-center justify-center lg:justify-start gap-2.5 h-10 px-2.5 rounded-xl text-sm transition-colors duration-150"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="kala-nav-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border-strong)',
                    }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  <AliveNavIcon id="pengaturan" active={isActive} size={22} />
                  <span
                    className="hidden lg:inline"
                    style={{
                      color: isActive ? 'var(--ink)' : 'var(--secondary)',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    Pengaturan
                  </span>
                </span>
              </>
            )}
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp Editorial 6-Hue Top Ribbon (flat harmonious spectrum, zero neon) */}
        <div className="h-[3px] w-full flex shrink-0" aria-hidden="true">
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-keuangan-dot)' }} />
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-olahraga-dot)' }} />
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-habit-dot)' }} />
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-buku-dot)' }} />
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-agenda-dot)' }} />
          <span className="flex-1" style={{ backgroundColor: 'var(--mod-catatan-dot)' }} />
        </div>

        {/* Top Utility Header */}
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-sm"
          style={{
            backgroundColor: isDark ? 'rgba(21, 20, 18, 0.88)' : 'rgba(250, 247, 242, 0.88)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
            {/* Mobile Brand */}
            <div className="flex items-center gap-2.5 min-w-0 md:hidden">
              <Link to="/" className="group flex items-center gap-2">
                <KalMascot size={26} className="alive-nav-icon" />
                <span className="text-base font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
                  .kala
                </span>
              </Link>
              {sync.mode === 'preview' && (
                <Link
                  to="/masuk"
                  className="text-xs px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--raised)',
                    borderColor: 'var(--border)',
                    color: 'var(--primary)',
                  }}
                >
                  Pratinjau
                </Link>
              )}
            </div>

            {/* Desktop Command Search Trigger */}
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="kala-interactive h-10 w-64 lg:w-80 px-3 rounded-xl border flex items-center justify-between text-xs cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--muted)',
                }}
              >
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4" strokeWidth={1.5} />
                  <span>Cari di .kala</span>
                </span>
                <kbd
                  className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--raised)' }}
                >
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Right Utility Controls */}
            <div className="flex items-center gap-2 shrink-0">
              <SyncStatusBadge sync={sync} />

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                className="kala-interactive w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--secondary)',
                }}
              >
                {isDark ? (
                  <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} />
                ) : (
                  <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />
                )}
              </button>

              <NotificationsButton />

              <button
                type="button"
                onClick={() => navigate(sync.mode === 'account' ? '/pengaturan' : '/masuk')}
                aria-label={sync.mode === 'account' ? 'Pengaturan akun' : 'Masuk akun'}
                className="kala-interactive w-10 h-10 rounded-full border flex items-center justify-center text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink)',
                }}
              >
                {initial}
              </button>
            </div>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-safe-dock md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Floating Bottom Navigation Bar (< 768px) with Living Icons */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 h-16 rounded-2xl px-2 flex items-center justify-around"
        style={{
          backgroundColor: 'var(--dock-bg)',
          color: 'var(--dock-fg)',
          boxShadow: 'var(--shadow-float)',
          marginBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <NavLink
          to="/"
          end
          aria-label="Beranda"
          className="group w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5"
          style={({ isActive }) => ({
            backgroundColor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
            opacity: isActive ? 1 : 0.8,
          })}
        >
          {({ isActive }) => (
            <>
              <AliveNavIcon id="beranda" active={isActive} size={20} />
              <span className="text-[10px]">Beranda</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/kesehatan"
          aria-label="Kesehatan"
          className="group w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5"
          style={({ isActive }) => ({
            backgroundColor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
            opacity: isActive ? 1 : 0.8,
          })}
        >
          {({ isActive }) => (
            <>
              <AliveNavIcon id="kesehatan" active={isActive} size={20} />
              <span className="text-[10px]">Gerak</span>
            </>
          )}
        </NavLink>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          onClick={() => onOpenQuickRecord()}
          aria-label="Catat cepat"
          className="w-12 h-12 rounded-xl flex items-center justify-center cursor-pointer"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          <Plus className="w-5 h-5" strokeWidth={2.2} />
        </motion.button>

        <NavLink
          to="/keuangan"
          aria-label="Keuangan"
          className="group w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5"
          style={({ isActive }) => ({
            backgroundColor: isActive ? 'rgba(255,255,255,0.16)' : 'transparent',
            opacity: isActive ? 1 : 0.8,
          })}
        >
          {({ isActive }) => (
            <>
              <AliveNavIcon id="keuangan" active={isActive} size={20} />
              <span className="text-[10px]">Uang</span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label="Menu lainnya"
          className="w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer"
          style={{
            backgroundColor: moreOpen ? 'rgba(255,255,255,0.16)' : 'transparent',
            opacity: moreOpen ? 1 : 0.8,
          }}
        >
          <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.6} />
          <span className="text-[10px]">Lainnya</span>
        </button>
      </nav>

      {/* Mobile "Lainnya" Bottom Sheet with Living Icons */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end"
          style={{ backgroundColor: 'rgba(20, 18, 28, 0.45)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div
            data-lenis-prevent
            className="w-full rounded-t-3xl border-t p-5 space-y-4"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Semua modul .kala
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Tutup menu"
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {visibleMoreItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group kala-interactive min-h-12 px-3 py-2.5 rounded-xl border flex items-center gap-2.5 text-sm"
                  style={{
                    backgroundColor: item.bg,
                    borderColor: item.border,
                    color: 'var(--ink)',
                  }}
                >
                  <AliveNavIcon id={item.iconId} size={22} />
                  <span className="truncate font-medium">{item.label}</span>
                </Link>
              ))}

              {sync.mode === 'preview' && (
                <Link
                  to="/masuk"
                  className="kala-interactive min-h-12 px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-sm font-medium"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
                >
                  <LogIn className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  <span>Masuk / Daftar</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
