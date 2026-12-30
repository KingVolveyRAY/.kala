import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  analyzeMenstrualCycles,
  buildDailyTimeline,
  calculateBookPercent,
  evaluateMonthlyBudget,
  extractLocalDate,
  formatRupiah,
  getIsoWeekday,
  getWeekRangeMonSun,
  summarizeVitalityWeek,
  summarizeWeeklyWorkouts,
  type TimelineModule,
} from '@shared/calculations';
import { db } from '@/lib/db';
import {
  formatIsoTimeJakarta,
  formatLongDateId,
  formatMonthYearId,
  formatShortDateId,
  getMonthCalendarGrid,
  getTimeGreeting,
  getWeekdayShortId,
  ISO_WEEKDAYS_ID,
  shiftMonth,
  todayDateKey,
} from '@/lib/dates';
import { EmptyState } from '@/components/EmptyState';
import { KalMascot } from '@/components/KalMascot';
import { AliveCardBuddy } from '@/components/AliveIcons';
import { SplitWordTitle } from '@/components/SplitWordTitle';
import type { QuickRecordType } from '@/components/QuickRecordModal';
import type { FeaturePreferences } from '@/lib/preferences';
import type { SyncStateSnapshot } from '@/lib/sync-engine';

gsap.registerPlugin(ScrollTrigger);

const KalMascot3D = lazy(() =>
  import('@/components/KalMascot3D').then((m) => ({ default: m.KalMascot3D }))
);

const MODULE_DOT: Record<TimelineModule, string> = {
  keuangan: 'var(--mod-keuangan-dot)',
  olahraga: 'var(--mod-olahraga-dot)',
  buku: 'var(--mod-buku-dot)',
  habit: 'var(--mod-habit-dot)',
  agenda: 'var(--mod-agenda-dot)',
  catatan: 'var(--mod-catatan-dot)',
};

const MODULE_BG: Record<TimelineModule, string> = {
  keuangan: 'var(--mod-keuangan-bg)',
  olahraga: 'var(--mod-olahraga-bg)',
  buku: 'var(--mod-buku-bg)',
  habit: 'var(--mod-habit-bg)',
  agenda: 'var(--mod-agenda-bg)',
  catatan: 'var(--mod-catatan-bg)',
};

interface BerandaPageProps {
  sync: SyncStateSnapshot;
  featurePrefs: FeaturePreferences;
  isDark: boolean;
  celebrateKey: number;
  onOpenQuickRecord: (type?: QuickRecordType, date?: string) => void;
}

export default function BerandaPage({
  sync,
  featurePrefs,
  isDark,
  celebrateKey,
  onOpenQuickRecord,
}: BerandaPageProps) {
  const today = todayDateKey(sync.user?.timezone);
  const [selectedDate, setSelectedDate] = useState(today);
  const [calMonth, setCalMonth] = useState(today.slice(0, 7));
  const [kalGreetingIdx, setKalGreetingIdx] = useState(0);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const transactions = useLiveQuery(() => db.transactions.toArray(), [], []);
  const budgets = useLiveQuery(() => db.budgets.toArray(), [], []);
  const workouts = useLiveQuery(() => db.workouts.toArray(), [], []);
  const workoutGoals = useLiveQuery(() => db.workoutGoals.toArray(), [], []);
  const events = useLiveQuery(() => db.events.toArray(), [], []);
  const notes = useLiveQuery(() => db.notes.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], []);
  const books = useLiveQuery(() => db.books.toArray(), [], []);
  const readingLogs = useLiveQuery(() => db.readingLogs.toArray(), [], []);
  const menstrualLogs = useLiveQuery(
    () => (featurePrefs.enableMenstrualCalendar ? db.menstrualLogs.toArray() : []),
    [featurePrefs.enableMenstrualCalendar],
    []
  );
  const vitalityLogs = useLiveQuery(
    () => (featurePrefs.enableVitalityTracker ? db.vitalityLogs.toArray() : []),
    [featurePrefs.enableVitalityTracker],
    []
  );

  const cycleSummary = useMemo(
    () => (featurePrefs.enableMenstrualCalendar ? analyzeMenstrualCycles(menstrualLogs, today) : null),
    [featurePrefs.enableMenstrualCalendar, menstrualLogs, today]
  );

  const vitalitySummary = useMemo(
    () => (featurePrefs.enableVitalityTracker ? summarizeVitalityWeek(vitalityLogs, today) : null),
    [featurePrefs.enableVitalityTracker, vitalityLogs, today]
  );

  // GSAP ScrollTrigger subtle section reveal (StrictMode-safe, separate wrapper from Motion elements)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const sections = gsap.utils.toArray<HTMLElement>('[data-gsap-reveal]');
      sections.forEach((sec) => {
        gsap.fromTo(
          sec,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sec,
              start: 'top 95%',
              once: true,
            },
          }
        );
      });
    },
    { scope: pageRef }
  );

  const categoryNames = useMemo(
    () => new Map(categories.filter((c) => !c.deletedAt).map((c) => [c.id, c.name])),
    [categories]
  );

  const dayTransactions = useMemo(
    () => transactions.filter((t) => !t.deletedAt && t.date === selectedDate),
    [transactions, selectedDate]
  );

  const dayExpense = useMemo(
    () => dayTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [dayTransactions]
  );

  const dayIncome = useMemo(
    () => dayTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [dayTransactions]
  );

  const spendingByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of dayTransactions) {
      if (tx.type !== 'expense') continue;
      const name = categoryNames.get(tx.categoryId) ?? 'Lainnya';
      map.set(name, (map.get(name) ?? 0) + tx.amount);
    }
    return Array.from(map.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        pct: dayExpense > 0 ? Math.round((amount / dayExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [dayTransactions, categoryNames, dayExpense]);

  const monthBudget = useMemo(
    () => evaluateMonthlyBudget(transactions, budgets, selectedDate.slice(0, 7), null),
    [transactions, budgets, selectedDate]
  );

  const dayWorkouts = useMemo(
    () => workouts.filter((w) => !w.deletedAt && w.date === selectedDate),
    [workouts, selectedDate]
  );
  const dayWorkoutMin = dayWorkouts.reduce((s, w) => s + w.durationMin, 0);
  const dayWorkoutKm = dayWorkouts.reduce((s, w) => s + (w.distanceM ?? 0), 0) / 1000;

  const activeGoal = workoutGoals.find((g) => !g.deletedAt)?.sessionsPerWeek ?? 3;
  const weeklyWorkout = useMemo(
    () => summarizeWeeklyWorkouts(workouts, selectedDate, activeGoal),
    [workouts, selectedDate, activeGoal]
  );

  const currentBook = useMemo(() => {
    const active = books.filter((b) => !b.deletedAt);
    return active.find((b) => b.status === 'reading') || active[0] || null;
  }, [books]);

  const activeNotes = useMemo(
    () =>
      notes
        .filter((n) => !n.deletedAt && !n.archived)
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)),
    [notes]
  );

  const selectedWeekday = getIsoWeekday(selectedDate);
  const activeHabitsForDay = useMemo(
    () => habits.filter((h) => !h.deletedAt && h.activeDays.includes(selectedWeekday)),
    [habits, selectedWeekday]
  );
  const doneHabitsForDay = useMemo(() => {
    const set = new Set(
      habitLogs.filter((l) => !l.deletedAt && l.date === selectedDate).map((l) => l.habitId)
    );
    return activeHabitsForDay.filter((h) => set.has(h.id)).length;
  }, [habitLogs, selectedDate, activeHabitsForDay]);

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

  const activeDatesSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of transactions) if (!t.deletedAt) set.add(t.date);
    for (const w of workouts) if (!w.deletedAt) set.add(w.date);
    for (const l of habitLogs) if (!l.deletedAt) set.add(l.date);
    for (const r of readingLogs) if (!r.deletedAt) set.add(r.date);
    for (const e of events) if (!e.deletedAt) set.add(extractLocalDate(e.startAt));
    return set;
  }, [transactions, workouts, habitLogs, readingLogs, events]);

  const weekStrip = useMemo(() => getWeekRangeMonSun(selectedDate).days, [selectedDate]);
  const calCells = useMemo(() => getMonthCalendarGrid(calMonth), [calMonth]);

  const displayName = sync.user?.name?.split(' ')[0] || 'Teman .kala';
  const greeting = getTimeGreeting(sync.user?.timezone);

  // Living Kal companion contextual whisper
  const kalLines = useMemo(
    () => [
      timeline.length > 0
        ? `${timeline.length} momen tercatat pada ${selectedDate === today ? 'hari ini' : formatShortDateId(selectedDate)}`
        : 'Linimasa masih kosong, ketuk + Catat untuk mulai',
      `Olahraga pekan ini ${weeklyWorkout.sessions} dari ${weeklyWorkout.goalSessions} sesi target`,
      monthBudget.level !== 'unset'
        ? `Anggaran bulan ini tersisa ${formatRupiah(monthBudget.remaining)}`
        : 'Atur anggaran bulanan di Keuangan agar pengeluaran terjaga',
    ],
    [timeline.length, selectedDate, today, weeklyWorkout, monthBudget]
  );

  const selectDate = (dk: string) => {
    setSelectedDate(dk);
    setCalMonth(dk.slice(0, 7));
  };

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Greeting & GSAP SplitWordTitle Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
            {greeting}, {displayName}
          </p>
          <SplitWordTitle
            text={formatLongDateId(selectedDate)}
            as="h1"
            className="text-2xl sm:text-[28px] font-medium tracking-tight mt-0.5"
          />
        </div>
        <div className="flex items-center gap-2">
          {selectedDate !== today && (
            <>
              <button
                type="button"
                onClick={() => selectDate(today)}
                className="kala-interactive h-9 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--primary)',
                }}
              >
                Kembali ke hari ini
              </button>
              <button
                type="button"
                onClick={() => onOpenQuickRecord(undefined, selectedDate)}
                className="kala-interactive hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-medium border cursor-pointer"
                style={{
                  backgroundColor: 'var(--raised)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink)',
                }}
              >
                <Plus className="w-4 h-4" strokeWidth={1.6} />
                <span>Catat {formatShortDateId(selectedDate)}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* MOBILE ONLY (< md): Weekly Date Strip + Interactive 3D Kal Strip + Colorful Living Bento */}
      <section className="md:hidden space-y-4">
        <div
          className="flex items-center gap-1 p-1.5 rounded-2xl border"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {weekStrip.map((dk) => {
            const active = dk === selectedDate;
            const hasActivity = activeDatesSet.has(dk);
            return (
              <button
                key={dk}
                type="button"
                onClick={() => selectDate(dk)}
                className="kala-interactive flex-1 py-2 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--primary)' : 'transparent',
                  color: active ? 'var(--on-primary)' : 'var(--ink)',
                }}
              >
                <span className="text-[11px] opacity-75">{getWeekdayShortId(dk)}</span>
                <span className="text-xs font-medium font-mono-num">{Number(dk.slice(8, 10))}</span>
                <span
                  className="w-1 h-1 rounded-full"
                  style={{
                    backgroundColor: active
                      ? 'var(--on-primary)'
                      : hasActivity
                        ? 'var(--primary)'
                        : 'transparent',
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Compact Mobile 3D Kal Companion Card */}
        <div
          className="kala-card p-3.5 flex items-center gap-3"
          style={{
            backgroundColor: 'var(--mod-beranda-bg)',
            borderColor: 'var(--mod-beranda-border)',
          }}
        >
          <Suspense fallback={<KalMascot size={56} />}>
            <KalMascot3D
              size={72}
              isDark={isDark}
              celebrateKey={celebrateKey}
              onInteract={() => setKalGreetingIdx((i) => (i + 1) % kalLines.length)}
              className="shrink-0"
            />
          </Suspense>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-medium" style={{ color: 'var(--primary)' }}>
              Kal · Teman Waktumu
            </p>
            <p className="text-xs leading-snug" style={{ color: 'var(--ink)' }}>
              {kalLines[kalGreetingIdx]}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
            Ringkasanmu
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Keuangan (tall 2-row card with smiling wallet buddy) */}
            <Link
              to="/keuangan"
              className="group kala-interactive row-span-2 rounded-2xl p-3.5 border flex flex-col justify-between min-h-[164px]"
              style={{
                backgroundColor: 'var(--mod-keuangan-bg)',
                borderColor: 'var(--mod-keuangan-border)',
                color: 'var(--mod-keuangan-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-keuangan-dot)' }} />
                  Keuangan
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-75" strokeWidth={1.5} />
              </div>
              <div className="my-1.5">
                <AliveCardBuddy kind="wallet" size={40} />
              </div>
              <div className="space-y-1">
                <div className="text-lg font-medium font-mono-num leading-tight">{formatRupiah(dayExpense)}</div>
                <div className="text-xs opacity-85">
                  {dayTransactions.length} transaksi · Masuk {formatRupiah(dayIncome)}
                </div>
                {monthBudget.level !== 'unset' && (
                  <div className="text-xs pt-1 border-t border-current/15 font-mono-num">
                    Sisa {formatRupiah(monthBudget.remaining)}
                  </div>
                )}
              </div>
            </Link>

            {/* Olahraga */}
            <Link
              to="/kesehatan"
              className="group kala-interactive rounded-2xl p-3.5 border flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--mod-olahraga-bg)',
                borderColor: 'var(--mod-olahraga-border)',
                color: 'var(--mod-olahraga-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-olahraga-dot)' }} />
                  Olahraga
                </span>
                <AliveCardBuddy kind="heart" size={28} />
              </div>
              <div className="mt-2">
                <div className="text-base font-medium font-mono-num">{dayWorkoutMin} menit</div>
                <div className="text-xs opacity-85">
                  {weeklyWorkout.sessions} dari {weeklyWorkout.goalSessions} sesi pekan ini
                </div>
              </div>
            </Link>

            {/* Catatan */}
            <Link
              to="/catatan"
              className="group kala-interactive rounded-2xl p-3.5 border flex flex-col justify-between"
              style={{
                backgroundColor: 'var(--mod-catatan-bg)',
                borderColor: 'var(--mod-catatan-border)',
                color: 'var(--mod-catatan-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-catatan-dot)' }} />
                  Catatan
                </span>
                <AliveCardBuddy kind="note" size={26} />
              </div>
              <div className="mt-2">
                <div className="text-sm font-medium font-mono-num">{activeNotes.length} catatan</div>
                <div className="text-xs opacity-85 truncate">
                  {activeNotes[0]?.title || 'Belum ada catatan'}
                </div>
              </div>
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Link
              to="/agenda"
              className="group kala-interactive rounded-2xl p-3 border flex flex-col justify-between min-h-[92px]"
              style={{
                backgroundColor: 'var(--mod-agenda-bg)',
                borderColor: 'var(--mod-agenda-border)',
                color: 'var(--mod-agenda-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Agenda</span>
                <AliveCardBuddy kind="agenda" size={22} />
              </div>
              <div>
                <div className="text-sm font-medium font-mono-num">{dayEvents.length} acara</div>
                <div className="text-[11px] opacity-80 truncate">
                  {dayEvents[0] ? formatIsoTimeJakarta(dayEvents[0].startAt) : 'Luang'}
                </div>
              </div>
            </Link>

            <Link
              to="/buku"
              className="group kala-interactive rounded-2xl p-3 border flex flex-col justify-between min-h-[92px]"
              style={{
                backgroundColor: 'var(--mod-buku-bg)',
                borderColor: 'var(--mod-buku-border)',
                color: 'var(--mod-buku-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Bacaan</span>
                <AliveCardBuddy kind="book" size={22} />
              </div>
              <div>
                <div className="text-sm font-medium font-mono-num">
                  {currentBook ? `${calculateBookPercent(currentBook.currentPage, currentBook.totalPages)}%` : '0%'}
                </div>
                <div className="text-[11px] opacity-80 truncate">{currentBook?.title || 'Belum ada'}</div>
              </div>
            </Link>

            <Link
              to="/kebiasaan"
              className="group kala-interactive rounded-2xl p-3 border flex flex-col justify-between min-h-[92px]"
              style={{
                backgroundColor: 'var(--mod-habit-bg)',
                borderColor: 'var(--mod-habit-border)',
                color: 'var(--mod-habit-ink)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Habit</span>
                <AliveCardBuddy kind="habit" size={22} />
              </div>
              <div>
                <div className="text-sm font-medium font-mono-num">
                  {doneHabitsForDay}/{activeHabitsForDay.length}
                </div>
                <div className="text-[11px] opacity-80">Selesai</div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* DESKTOP & TABLET (>= md): 3 Expressive Living Pastel Summary Cards */}
      <section className="hidden md:grid md:grid-cols-3 gap-4">
        {/* Pengeluaran Card + Smiling Wallet Buddy */}
        <motion.div
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.985 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        >
          <Link
            to="/keuangan"
            className="group rounded-2xl p-5 border flex flex-col justify-between min-h-[140px] transition-[border-color,box-shadow] duration-200 hover:shadow-md"
            style={{
              backgroundColor: 'var(--mod-keuangan-bg)',
              borderColor: 'var(--mod-keuangan-border)',
              color: 'var(--mod-keuangan-ink)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-medium">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-keuangan-dot)' }} />
                Pengeluaran
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75" strokeWidth={1.5} />
            </div>
            <div className="flex items-end justify-between gap-3 mt-3">
              <div className="min-w-0">
                <div className="text-2xl font-medium font-mono-num tracking-tight">{formatRupiah(dayExpense)}</div>
                <p className="text-xs mt-1 opacity-85 truncate">
                  Masuk {formatRupiah(dayIncome)}
                  {monthBudget.level !== 'unset' ? ` · Sisa ${formatRupiah(monthBudget.remaining)}` : ''}
                </p>
              </div>
              <AliveCardBuddy kind="wallet" size={50} />
            </div>
          </Link>
        </motion.div>

        {/* Olahraga Card + Beating Heart Buddy */}
        <motion.div
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.985 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        >
          <Link
            to="/kesehatan"
            className="group rounded-2xl p-5 border flex flex-col justify-between min-h-[140px] transition-[border-color,box-shadow] duration-200 hover:shadow-md"
            style={{
              backgroundColor: 'var(--mod-olahraga-bg)',
              borderColor: 'var(--mod-olahraga-border)',
              color: 'var(--mod-olahraga-ink)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-medium">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-olahraga-dot)' }} />
                Olahraga
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75" strokeWidth={1.5} />
            </div>
            <div className="flex items-end justify-between gap-3 mt-3">
              <div className="min-w-0">
                <div className="text-2xl font-medium font-mono-num tracking-tight">{dayWorkouts.length} sesi</div>
                <p className="text-xs mt-1 opacity-85 font-mono-num truncate">
                  {dayWorkoutMin} mnt · {dayWorkoutKm.toFixed(1).replace('.', ',')} km · Pekan {weeklyWorkout.sessions}/
                  {weeklyWorkout.goalSessions}
                </p>
              </div>
              <AliveCardBuddy kind="heart" size={48} />
            </div>
          </Link>
        </motion.div>

        {/* Sedang Dibaca Card + Curious Book Buddy */}
        <motion.div
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.985 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        >
          <Link
            to="/buku"
            className="group rounded-2xl p-5 border flex flex-col justify-between min-h-[140px] transition-[border-color,box-shadow] duration-200 hover:shadow-md"
            style={{
              backgroundColor: 'var(--mod-buku-bg)',
              borderColor: 'var(--mod-buku-border)',
              color: 'var(--mod-buku-ink)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-medium">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-buku-dot)' }} />
                Sedang dibaca
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-75" strokeWidth={1.5} />
            </div>
            <div className="flex items-end justify-between gap-3 mt-3">
              <div className="min-w-0">
                {currentBook ? (
                  <>
                    <div className="text-xl font-medium tracking-tight truncate">{currentBook.title}</div>
                    <p className="text-xs mt-1 opacity-85 font-mono-num">
                      Hal {currentBook.currentPage} dari {currentBook.totalPages} (
                      {calculateBookPercent(currentBook.currentPage, currentBook.totalPages)}%)
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-lg font-medium">Belum ada buku</div>
                    <p className="text-xs mt-1 opacity-85">Tambahkan bacaan pertamamu</p>
                  </>
                )}
              </div>
              <AliveCardBuddy kind="book" size={48} />
            </div>
          </Link>
        </motion.div>
      </section>

      {/* OPT-IN SPECIAL MODULES STRIP (Strictly hidden unless enabled via Masuk / Pengaturan) */}
      {(featurePrefs.enableMenstrualCalendar || featurePrefs.enableVitalityTracker) && (
        <section
          className={`grid grid-cols-1 ${
            featurePrefs.enableMenstrualCalendar && featurePrefs.enableVitalityTracker
              ? 'md:grid-cols-2'
              : ''
          } gap-4`}
        >
          {featurePrefs.enableMenstrualCalendar && cycleSummary && (
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            >
              <Link
                to="/siklus"
                className="group rounded-2xl p-4 sm:p-5 border flex items-center justify-between gap-4 transition-[border-color,box-shadow] duration-200 hover:shadow-sm"
                style={{
                  backgroundColor: 'var(--mod-siklus-bg)',
                  borderColor: 'var(--mod-siklus-border)',
                  color: 'var(--mod-siklus-ink)',
                }}
              >
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-siklus-dot)' }} />
                    Kalender Menstruasi · Privat
                  </span>
                  <div className="text-base sm:text-lg font-medium tracking-tight">
                    {cycleSummary.nextPeriodStart
                      ? cycleSummary.daysUntilNextPeriod !== null && cycleSummary.daysUntilNextPeriod > 0
                        ? `Prediksi haid ${cycleSummary.daysUntilNextPeriod} hari lagi`
                        : cycleSummary.daysUntilNextPeriod === 0
                          ? 'Diperkirakan mulai hari ini'
                          : `Hari siklus ke-${cycleSummary.currentCycleDay ?? 1}`
                      : 'Catat siklus menstruasi pertamamu'}
                  </div>
                  <p className="text-xs opacity-85 truncate">
                    {cycleSummary.nextPeriodStart
                      ? `Sekitar ${formatShortDateId(cycleSummary.nextPeriodStart)} · Rata-rata ${cycleSummary.averageCycleLength} hari`
                      : 'Ketuk untuk menandai tanggal, gejala, dan prediksi otomatis'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <AliveCardBuddy kind="cycle" size={44} />
                  <ArrowUpRight className="w-4 h-4 opacity-75" strokeWidth={1.5} />
                </div>
              </Link>
            </motion.div>
          )}

          {featurePrefs.enableVitalityTracker && vitalitySummary && (
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            >
              <Link
                to="/vitalitas"
                className="group rounded-2xl p-4 sm:p-5 border flex items-center justify-between gap-4 transition-[border-color,box-shadow] duration-200 hover:shadow-sm"
                style={{
                  backgroundColor: 'var(--mod-vitalitas-bg)',
                  borderColor: 'var(--mod-vitalitas-border)',
                  color: 'var(--mod-vitalitas-ink)',
                }}
              >
                <div className="min-w-0 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-vitalitas-dot)' }} />
                    Vitalitas &amp; Latihan
                  </span>
                  <div className="text-base sm:text-lg font-medium tracking-tight font-mono-num">
                    {vitalitySummary.loggedDays > 0
                      ? `Skor ${vitalitySummary.vitalityScore}/100 · Tidur ${vitalitySummary.avgSleepHours.toFixed(1).replace('.', ',')} jam`
                      : 'Mulai check-in vitalitas hari ini'}
                  </div>
                  <p className="text-xs opacity-85 truncate">
                    {vitalitySummary.loggedDays > 0
                      ? `Hidrasi ${vitalitySummary.avgWaterGlasses.toFixed(1).replace('.', ',')}/8 gelas · Streak ${vitalitySummary.streakDays} hari`
                      : 'Pantau energi, tidur, hidrasi 2L, latihan kekuatan & PR'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <AliveCardBuddy kind="vitality" size={44} />
                  <ArrowUpRight className="w-4 h-4 opacity-75" strokeWidth={1.5} />
                </div>
              </Link>
            </motion.div>
          )}
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7/12): Spending Breakdown + Chronological Linimasa */}
        <div className="lg:col-span-7 space-y-5">
          {/* Daily Spending by Category */}
          <div data-gsap-reveal>
            <section className="kala-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                    Pengeluaran {selectedDate === today ? 'hari ini' : formatShortDateId(selectedDate)}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                    {monthBudget.level !== 'unset'
                      ? `Anggaran bulan ini ${monthBudget.percent}% terpakai`
                      : 'Ringkasan per kategori'}
                  </p>
                </div>
                <Link
                  to="/keuangan"
                  className="text-xs font-medium inline-flex items-center gap-1"
                  style={{ color: 'var(--primary)' }}
                >
                  <span>Detail</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>

              {spendingByCategory.length === 0 ? (
                <EmptyState
                  compact
                  title="Belum ada pengeluaran pada tanggal ini"
                  description="Catat pengeluaran cepat untuk memantau anggaran harianmu."
                  actionLabel="Catat pengeluaran"
                  onAction={() => onOpenQuickRecord('expense', selectedDate)}
                />
              ) : (
                <div className="space-y-3">
                  {spendingByCategory.map((row, idx) => {
                    const barColors = [
                      'var(--mod-keuangan-dot)',
                      'var(--mod-agenda-dot)',
                      'var(--mod-olahraga-dot)',
                      'var(--mod-catatan-dot)',
                      'var(--mod-habit-dot)',
                      'var(--mod-buku-dot)',
                    ];
                    const barColor = barColors[idx % barColors.length];
                    return (
                      <div key={row.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-2" style={{ color: 'var(--ink)' }}>
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: barColor }}
                            />
                            {row.name}
                          </span>
                          <span className="font-mono-num font-medium" style={{ color: 'var(--ink)' }}>
                            {formatRupiah(row.amount)}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--raised)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(6, row.pct)}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Unified Chronological Linimasa */}
          <div data-gsap-reveal>
            <section className="kala-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                    Linimasa {selectedDate === today ? 'hari ini' : formatShortDateId(selectedDate)}
                  </h2>
                  <p className="text-xs mt-0.5 font-mono-num" style={{ color: 'var(--muted)' }}>
                    {timeline.length} aktivitas lintas modul
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenQuickRecord(undefined, selectedDate)}
                  className="kala-interactive h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: 'var(--raised)', color: 'var(--ink)' }}
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Tambah</span>
                </button>
              </div>

              {timeline.length === 0 ? (
                <EmptyState
                  compact
                  title="Linimasa tanggal ini masih kosong"
                  description="Semua pengeluaran, olahraga, bacaan, kebiasaan, agenda, dan catatan akan berkumpul di sini."
                  actionLabel="Mulai mencatat"
                  onAction={() => onOpenQuickRecord(undefined, selectedDate)}
                />
              ) : (
                <div>
                  {timeline.map((item, idx) => {
                    const isLast = idx === timeline.length - 1;
                    return (
                      <div key={item.id} className="flex items-stretch gap-3">
                        <div className="w-12 shrink-0 flex flex-col items-center pt-2.5">
                          <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
                            {item.time}
                          </span>
                          {!isLast && (
                            <div
                              className="w-px flex-1 mt-1.5 min-h-[20px]"
                              style={{ backgroundColor: 'var(--border)' }}
                            />
                          )}
                        </div>

                        <motion.div
                          whileHover={{ x: 2 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="flex-1 mb-2.5 min-w-0"
                        >
                          <Link
                            to={item.route}
                            className="px-3.5 py-3 rounded-xl border flex items-center justify-between gap-3 min-w-0 transition-[background-color,border-color] duration-150"
                            style={{
                              backgroundColor: 'var(--surface)',
                              borderColor: 'var(--border)',
                              borderLeftWidth: '3px',
                              borderLeftColor: MODULE_DOT[item.module],
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                                style={{ backgroundColor: MODULE_BG[item.module] }}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{ backgroundColor: MODULE_DOT[item.module] }}
                                />
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                                  {item.title}
                                </p>
                                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--secondary)' }}>
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>
                            <span
                              className="text-xs font-mono-num font-medium shrink-0"
                              style={{
                                color: item.tone === 'positive' ? 'var(--positive)' : 'var(--ink)',
                              }}
                            >
                              {item.rightText}
                            </span>
                          </Link>
                        </motion.div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Right Column (5/12): Interactive Three.js 3D Kal Companion + Mini Calendar + Agenda */}
        <div className="lg:col-span-5 space-y-5">
          {/* Desktop 3D Kal Mascot Companion Card */}
          <div data-gsap-reveal className="hidden md:block">
            <section
              className="kala-card p-4 flex items-center gap-4"
              style={{
                backgroundColor: 'var(--mod-beranda-bg)',
                borderColor: 'var(--mod-beranda-border)',
              }}
            >
              <div
                className="rounded-2xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--mod-beranda-border)',
                  width: 112,
                  height: 112,
                }}
              >
                <Suspense fallback={<KalMascot size={68} />}>
                  <KalMascot3D
                    size={110}
                    isDark={isDark}
                    celebrateKey={celebrateKey}
                    onInteract={() => setKalGreetingIdx((i) => (i + 1) % kalLines.length)}
                  />
                </Suspense>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-lg"
                    style={{ backgroundColor: 'var(--mod-buku-bg)', color: 'var(--mod-buku-ink)' }}
                  >
                    Kal · Maskot 3D
                  </span>
                  <span className="text-[11px] font-mono-num" style={{ color: 'var(--muted)' }}>
                    Ketuk Kal
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug" style={{ color: 'var(--ink)' }}>
                  {kalLines[kalGreetingIdx]}
                </p>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  Arahkan kursor untuk disapa, atau tekan N untuk mencatat cepat.
                </p>
              </div>
            </section>
          </div>

          {/* Mini Calendar */}
          <div data-gsap-reveal>
            <section className="kala-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  {formatMonthYearId(calMonth)}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCalMonth((m) => shiftMonth(m, -1))}
                    aria-label="Bulan sebelumnya"
                    className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMonth((m) => shiftMonth(m, 1))}
                    aria-label="Bulan berikutnya"
                    className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs" style={{ color: 'var(--muted)' }}>
                {ISO_WEEKDAYS_ID.map((w) => (
                  <span key={w.day} className="py-1">
                    {w.short}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calCells.map((cell) => {
                  const isSelected = cell.dateKey === selectedDate;
                  const isToday = cell.dateKey === today;
                  const hasData = activeDatesSet.has(cell.dateKey);
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => selectDate(cell.dateKey)}
                      className="kala-interactive h-9 rounded-xl flex flex-col items-center justify-center text-xs font-mono-num cursor-pointer border"
                      style={{
                        backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                        borderColor: isToday && !isSelected ? 'var(--primary)' : 'transparent',
                        color: isSelected
                          ? 'var(--on-primary)'
                          : cell.inCurrentMonth
                            ? 'var(--ink)'
                            : 'var(--muted)',
                        opacity: cell.inCurrentMonth ? 1 : 0.45,
                      }}
                    >
                      <span>{cell.dayNumber}</span>
                      <span
                        className="w-1 h-1 rounded-full mt-0.5"
                        style={{
                          backgroundColor: hasData
                            ? isSelected
                              ? 'var(--on-primary)'
                              : 'var(--primary)'
                            : 'transparent',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Agenda for Selected Date */}
          <div data-gsap-reveal>
            <section className="kala-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  Agenda {selectedDate === today ? 'hari ini' : formatShortDateId(selectedDate)}
                </h2>
                <Link
                  to="/agenda"
                  className="text-xs font-medium inline-flex items-center gap-1"
                  style={{ color: 'var(--primary)' }}
                >
                  <span>Semua</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>

              {dayEvents.length === 0 ? (
                <div
                  className="rounded-xl p-4 flex items-center gap-3"
                  style={{ backgroundColor: 'var(--raised)' }}
                >
                  <div
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    <KalMascot size={24} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium" style={{ color: 'var(--ink)' }}>
                      Belum ada agenda pada tanggal ini
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenQuickRecord('event', selectedDate)}
                      className="text-xs font-medium mt-0.5 cursor-pointer"
                      style={{ color: 'var(--primary)' }}
                    >
                      Tambah agenda baru
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-xl border flex items-start gap-3"
                      style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
                    >
                      <span
                        className="text-xs font-mono-num font-medium shrink-0 pt-0.5"
                        style={{ color: 'var(--primary)' }}
                      >
                        {formatIsoTimeJakarta(ev.startAt)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                          {ev.title}
                        </p>
                        {ev.location && (
                          <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                            {ev.location}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
