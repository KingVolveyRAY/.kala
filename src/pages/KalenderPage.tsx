import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { buildDailyTimeline, extractLocalDate, type TimelineModule } from '@shared/calculations';
import { db } from '@/lib/db';
import {
  formatIsoTimeJakarta,
  formatLongDateId,
  formatMonthYearId,
  getMonthCalendarGrid,
  ISO_WEEKDAYS_ID,
  shiftMonth,
  todayDateKey,
} from '@/lib/dates';
import { EmptyState } from '@/components/EmptyState';
import type { QuickRecordType } from '@/components/QuickRecordModal';

const MODULE_DOT: Record<TimelineModule, string> = {
  keuangan: 'var(--mod-keuangan-dot)',
  olahraga: 'var(--mod-olahraga-dot)',
  buku: 'var(--mod-buku-dot)',
  habit: 'var(--mod-habit-dot)',
  agenda: 'var(--mod-agenda-dot)',
  catatan: 'var(--mod-catatan-dot)',
};

export default function KalenderPage({
  onOpenQuickRecord,
}: {
  onOpenQuickRecord: (type?: QuickRecordType, date?: string) => void;
}) {
  const today = todayDateKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));

  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const transactions = useLiveQuery(() => db.transactions.toArray(), [], []);
  const workouts = useLiveQuery(() => db.workouts.toArray(), [], []);
  const events = useLiveQuery(() => db.events.toArray(), [], []);
  const notes = useLiveQuery(() => db.notes.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], []);
  const books = useLiveQuery(() => db.books.toArray(), [], []);
  const readingLogs = useLiveQuery(() => db.readingLogs.toArray(), [], []);

  const categoryNames = useMemo(
    () => new Map(categories.filter((c) => !c.deletedAt).map((c) => [c.id, c.name])),
    [categories]
  );

  // Track which modules have data per date for crisp dot markers
  const dotsByDate = useMemo(() => {
    const map = new Map<string, Set<TimelineModule>>();
    const add = (dk: string, mod: TimelineModule) => {
      if (!dk) return;
      if (!map.has(dk)) map.set(dk, new Set());
      map.get(dk)!.add(mod);
    };
    for (const t of transactions) if (!t.deletedAt) add(t.date, 'keuangan');
    for (const w of workouts) if (!w.deletedAt) add(w.date, 'olahraga');
    for (const e of events) if (!e.deletedAt) add(extractLocalDate(e.startAt), 'agenda');
    for (const l of habitLogs) if (!l.deletedAt) add(l.date, 'habit');
    for (const r of readingLogs) if (!r.deletedAt) add(r.date, 'buku');
    for (const n of notes) if (!n.deletedAt && !n.archived) add(extractLocalDate(n.updatedAt), 'catatan');
    return map;
  }, [transactions, workouts, events, habitLogs, readingLogs, notes]);

  const cells = useMemo(() => getMonthCalendarGrid(month), [month]);

  const dayEvents = useMemo(
    () =>
      events
        .filter((e) => !e.deletedAt && extractLocalDate(e.startAt) === selectedDate)
        .sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [events, selectedDate]
  );

  const timeline = useMemo(
    () =>
      buildDailyTimeline({
        date: selectedDate,
        transactions,
        categoryNames,
        workouts,
        notes,
        habits,
        habitLogs,
        books,
        readingLogs,
        events,
      }),
    [selectedDate, transactions, categoryNames, workouts, notes, habits, habitLogs, books, readingLogs, events]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Kalender
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Pilih tanggal untuk melihat agenda dan seluruh linimasa harian
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDate(today);
              setMonth(today.slice(0, 7));
            }}
            className="kala-interactive h-10 px-3 rounded-xl border text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            Hari ini
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickRecord(undefined, selectedDate)}
            className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>Catat tanggal ini</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar Grid (7/12) */}
        <section className="lg:col-span-7 kala-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium" style={{ color: 'var(--ink)' }}>
              {formatMonthYearId(month)}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMonth((m) => shiftMonth(m, -1))}
                aria-label="Bulan sebelumnya"
                className="kala-interactive w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
                aria-label="Bulan berikutnya"
                className="kala-interactive w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs" style={{ color: 'var(--muted)' }}>
            {ISO_WEEKDAYS_ID.map((w) => (
              <span key={w.day} className="py-1">
                {w.short}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const active = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === today;
              const mods = Array.from(dotsByDate.get(cell.dateKey) || []).slice(0, 4);
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className="kala-interactive h-14 sm:h-16 rounded-xl border p-1.5 flex flex-col items-center justify-between cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'var(--raised)',
                    borderColor: isToday && !active ? 'var(--primary)' : 'var(--border)',
                    color: active ? 'var(--on-primary)' : 'var(--ink)',
                    opacity: cell.inCurrentMonth ? 1 : 0.45,
                  }}
                >
                  <span className="text-xs font-mono-num font-medium">{cell.dayNumber}</span>
                  <div className="flex items-center gap-1 min-h-[6px]">
                    {mods.map((mod) => (
                      <span
                        key={mod}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: active ? 'var(--on-primary)' : MODULE_DOT[mod] }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Agenda & Linimasa (5/12) */}
        <section className="lg:col-span-5 kala-card p-5 space-y-4">
          <div>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Tanggal terpilih
            </p>
            <h2 className="text-base font-medium mt-0.5" style={{ color: 'var(--ink)' }}>
              {formatLongDateId(selectedDate)}
            </h2>
          </div>

          {dayEvents.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Agenda ({dayEvents.length})
              </p>
              {dayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl border flex items-start gap-3"
                  style={{
                    backgroundColor: 'var(--mod-agenda-bg)',
                    borderColor: 'var(--mod-agenda-border)',
                    color: 'var(--mod-agenda-ink)',
                  }}
                >
                  <span className="text-xs font-mono-num font-medium shrink-0">
                    {formatIsoTimeJakarta(ev.startAt)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{ev.title}</p>
                    {ev.location && <p className="text-xs opacity-80 truncate">{ev.location}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
              Linimasa ({timeline.length})
            </p>
            {timeline.length === 0 ? (
              <EmptyState
                compact
                title="Tidak ada catatan pada tanggal ini"
                description="Ketuk tombol di bawah untuk menambah agenda atau catatan aktivitas."
                actionLabel="Catat di tanggal ini"
                onAction={() => onOpenQuickRecord(undefined, selectedDate)}
              />
            ) : (
              <div className="space-y-2">
                {timeline.map((item) => (
                  <Link
                    key={item.id}
                    to={item.route}
                    className="kala-interactive p-3 rounded-xl border flex items-center justify-between gap-2.5"
                    style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono-num shrink-0" style={{ color: 'var(--muted)' }}>
                        {item.time}
                      </span>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: MODULE_DOT[item.module] }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate" style={{ color: 'var(--ink)' }}>
                          {item.title}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--muted)' }}>
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono-num shrink-0" style={{ color: 'var(--ink)' }}>
                      {item.rightText}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
