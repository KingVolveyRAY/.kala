import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  Droplets,
  FileText,
  Home,
  Lock,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Wallet,
  Zap,
} from 'lucide-react';
import { db } from '@/lib/db';
import type { FeaturePreferences } from '@/lib/preferences';
import type { QuickRecordType } from './QuickRecordModal';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenQuickRecord: (type?: QuickRecordType) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  featurePrefs: FeaturePreferences;
}

const ROUTES = [
  { label: 'Beranda', path: '/', icon: Home, group: 'Navigasi' },
  { label: 'Keuangan', path: '/keuangan', icon: Wallet, group: 'Navigasi' },
  { label: 'Kesehatan & Olahraga', path: '/kesehatan', icon: Activity, group: 'Navigasi' },
  { label: 'Kalender', path: '/kalender', icon: Calendar, group: 'Navigasi' },
  { label: 'Agenda', path: '/agenda', icon: Clock, group: 'Navigasi' },
  { label: 'Catatan', path: '/catatan', icon: FileText, group: 'Navigasi' },
  { label: 'Kebiasaan', path: '/kebiasaan', icon: CheckSquare, group: 'Navigasi' },
  { label: 'Buku', path: '/buku', icon: BookOpen, group: 'Navigasi' },
  { label: 'Informasi penting', path: '/info', icon: Lock, group: 'Navigasi' },
  { label: 'Pengaturan', path: '/pengaturan', icon: Settings, group: 'Navigasi' },
];

export function CommandPalette({
  open,
  onClose,
  onOpenQuickRecord,
  isDark,
  onToggleTheme,
  featurePrefs,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const notes = useLiveQuery(() => (open ? db.notes.toArray() : []), [open], []);
  const books = useLiveQuery(() => (open ? db.books.toArray() : []), [open], []);
  const events = useLiveQuery(() => (open ? db.events.toArray() : []), [open], []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 30);
  }, [open]);

  const q = query.trim().toLowerCase();

  const availableRoutes = useMemo(
    () => [
      ...ROUTES,
      ...(featurePrefs.enableMenstrualCalendar
        ? [{ label: 'Kalender Menstruasi & Siklus', path: '/siklus', icon: Droplets, group: 'Navigasi' }]
        : []),
      ...(featurePrefs.enableVitalityTracker
        ? [{ label: 'Vitalitas & Latihan', path: '/vitalitas', icon: Zap, group: 'Navigasi' }]
        : []),
    ],
    [featurePrefs.enableMenstrualCalendar, featurePrefs.enableVitalityTracker]
  );

  const filteredRoutes = useMemo(
    () => availableRoutes.filter((r) => !q || r.label.toLowerCase().includes(q)),
    [availableRoutes, q]
  );

  const matchedNotes = useMemo(
    () =>
      q
        ? notes
            .filter(
              (n) =>
                !n.deletedAt &&
                (n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
            )
            .slice(0, 4)
        : [],
    [notes, q]
  );

  const matchedBooks = useMemo(
    () =>
      q
        ? books
            .filter(
              (b) =>
                !b.deletedAt &&
                (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
            )
            .slice(0, 3)
        : [],
    [books, q]
  );

  const matchedEvents = useMemo(
    () =>
      q
        ? events
            .filter((e) => !e.deletedAt && e.title.toLowerCase().includes(q))
            .slice(0, 3)
        : [],
    [events, q]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
      style={{ backgroundColor: 'rgba(20, 18, 28, 0.45)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Palet perintah"
        className="w-full max-w-lg rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b" style={{ borderColor: 'var(--border)' }}>
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--muted)' }} strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Cari halaman, catatan, buku, atau aksi"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--ink)' }}
          />
          <kbd
            className="text-[11px] font-mono-num px-1.5 py-0.5 rounded border"
            style={{ borderColor: 'var(--border)', color: 'var(--muted)', backgroundColor: 'var(--raised)' }}
          >
            Esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {/* Quick Actions */}
          <div className="space-y-0.5">
            <p className="px-2.5 py-1 text-xs" style={{ color: 'var(--muted)' }}>
              Aksi cepat
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickRecord('expense');
              }}
              className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
              style={{ color: 'var(--ink)' }}
            >
              <Plus className="w-4 h-4" style={{ color: 'var(--primary)' }} strokeWidth={1.6} />
              <span>Catat pengeluaran baru</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickRecord('workout');
              }}
              className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
              style={{ color: 'var(--ink)' }}
            >
              <Activity className="w-4 h-4" style={{ color: 'var(--mod-olahraga-dot)' }} strokeWidth={1.5} />
              <span>Catat sesi olahraga</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleTheme();
                onClose();
              }}
              className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
              style={{ color: 'var(--ink)' }}
            >
              {isDark ? (
                <Sun className="w-4 h-4" style={{ color: 'var(--muted)' }} strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" style={{ color: 'var(--muted)' }} strokeWidth={1.5} />
              )}
              <span>{isDark ? 'Pindah ke mode terang' : 'Pindah ke mode gelap'}</span>
            </button>
          </div>

          {matchedNotes.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-xs" style={{ color: 'var(--muted)' }}>
                Catatan
              </p>
              {matchedNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    navigate('/catatan');
                    onClose();
                  }}
                  className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
                  style={{ color: 'var(--ink)' }}
                >
                  <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--mod-catatan-dot)' }} strokeWidth={1.5} />
                  <span className="truncate">{n.title || 'Catatan tanpa judul'}</span>
                </button>
              ))}
            </div>
          )}

          {matchedBooks.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-xs" style={{ color: 'var(--muted)' }}>
                Buku
              </p>
              {matchedBooks.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    navigate('/buku');
                    onClose();
                  }}
                  className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-sm cursor-pointer hover:bg-[var(--raised)]"
                  style={{ color: 'var(--ink)' }}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--mod-buku-dot)' }} strokeWidth={1.5} />
                    <span className="truncate">{b.title}</span>
                  </span>
                  <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
                    {b.currentPage}/{b.totalPages}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedEvents.length > 0 && (
            <div className="space-y-0.5">
              <p className="px-2.5 py-1 text-xs" style={{ color: 'var(--muted)' }}>
                Agenda
              </p>
              {matchedEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    navigate('/agenda');
                    onClose();
                  }}
                  className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
                  style={{ color: 'var(--ink)' }}
                >
                  <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--mod-agenda-dot)' }} strokeWidth={1.5} />
                  <span className="truncate">{ev.title}</span>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-0.5">
            <p className="px-2.5 py-1 text-xs" style={{ color: 'var(--muted)' }}>
              Halaman
            </p>
            {filteredRoutes.map((route) => {
              const Icon = route.icon;
              return (
                <button
                  key={route.path}
                  type="button"
                  onClick={() => {
                    navigate(route.path);
                    onClose();
                  }}
                  className="kala-interactive w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm cursor-pointer hover:bg-[var(--raised)]"
                  style={{ color: 'var(--ink)' }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--muted)' }} strokeWidth={1.5} />
                  <span>{route.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
