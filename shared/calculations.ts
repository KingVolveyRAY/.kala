import type {
  BookRecord,
  BudgetRecord,
  EventRecord,
  HabitLogRecord,
  HabitRecord,
  NoteRecord,
  ReadingLogRecord,
  TransactionRecord,
  WorkoutRecord,
} from './schemas.js';

/**
 * Format integer Rupiah strictly per PRD: Rp45.000 (no space, dot thousand separator)
 */
export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

/**
 * Parse a YYYY-MM-DD string safely into UTC components so timezone shifts never alter the day.
 */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function formatDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return formatDateKey(dt);
}

/**
 * ISO weekday: 1 = Senin (Mon) ... 7 = Minggu (Sun)
 */
export function getIsoWeekday(dateKey: string): number {
  const day = parseDateKey(dateKey).getUTCDay();
  return day === 0 ? 7 : day;
}

/**
 * Returns Monday..Sunday date range containing `dateKey`.
 */
export function getWeekRangeMonSun(dateKey: string): { start: string; end: string; days: string[] } {
  const iso = getIsoWeekday(dateKey);
  const start = addDays(dateKey, -(iso - 1));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return { start, end: days[6], days };
}

/**
 * Monthly budget evaluation with 80% warning and 100% alert per PRD 6.4.
 */
export interface BudgetStatus {
  budgetAmount: number;
  spent: number;
  remaining: number;
  percent: number;
  level: 'ok' | 'warning80' | 'exceeded100' | 'unset';
}

export function evaluateMonthlyBudget(
  transactions: TransactionRecord[],
  budgets: BudgetRecord[],
  month: string,
  categoryId: string | null = null
): BudgetStatus {
  const activeBudget = budgets.find(
    (b) => !b.deletedAt && b.month === month && (b.categoryId ?? null) === categoryId
  );

  const spent = transactions
    .filter((t) => {
      if (t.deletedAt || t.type !== 'expense') return false;
      if (!t.date.startsWith(month)) return false;
      if (categoryId !== null && t.categoryId !== categoryId) return false;
      return true;
    })
    .reduce((sum, t) => sum + t.amount, 0);

  if (!activeBudget || activeBudget.amount <= 0) {
    return { budgetAmount: 0, spent, remaining: 0, percent: 0, level: 'unset' };
  }

  const remaining = activeBudget.amount - spent;
  const percent = Math.round((spent / activeBudget.amount) * 100);
  const level: BudgetStatus['level'] =
    spent >= activeBudget.amount
      ? 'exceeded100'
      : spent / activeBudget.amount >= 0.8
        ? 'warning80'
        : 'ok';

  return {
    budgetAmount: activeBudget.amount,
    spent,
    remaining,
    percent,
    level,
  };
}

/**
 * Habit streak calculation per PRD 6.8:
 * - One log per habit per date.
 * - Inactive days do NOT break the streak.
 * - If today is active and not yet checked, streak still counts backwards from previous active day.
 */
export function calculateHabitStreak(
  habit: Pick<HabitRecord, 'id' | 'activeDays'>,
  logs: Pick<HabitLogRecord, 'habitId' | 'date' | 'deletedAt'>[],
  referenceDate: string
): number {
  const activeSet = new Set(habit.activeDays.length > 0 ? habit.activeDays : [1, 2, 3, 4, 5, 6, 7]);
  const completedDates = new Set(
    logs.filter((l) => !l.deletedAt && l.habitId === habit.id).map((l) => l.date)
  );

  let streak = 0;
  let cursor = referenceDate;

  // Look back up to 400 days
  for (let i = 0; i < 400; i++) {
    const weekday = getIsoWeekday(cursor);
    const isActive = activeSet.has(weekday);
    const isDone = completedDates.has(cursor);

    if (isDone) {
      streak += 1;
    } else if (isActive) {
      // Allow today to still be pending without breaking yesterday's active streak
      if (i > 0) {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }

  return streak;
}

/**
 * Book reading percentage per PRD 6.9: 84 / 240 -> 35%, clamped to [0, 100].
 */
export function calculateBookPercent(currentPage: number, totalPages: number): number {
  if (totalPages <= 0) return 0;
  const clamped = Math.max(0, Math.min(currentPage, totalPages));
  return Math.round((clamped / totalPages) * 100);
}

export function clampBookPage(page: number, totalPages: number): number {
  return Math.max(0, Math.min(Math.round(page), Math.max(1, Math.round(totalPages))));
}

/**
 * Weekly workout summary (Monday - Sunday per PRD 6.5).
 */
export interface WeeklyWorkoutSummary {
  weekStart: string;
  weekEnd: string;
  sessions: number;
  totalMinutes: number;
  totalDistanceM: number;
  goalSessions: number;
  dailyMinutes: { date: string; minutes: number; sessions: number }[];
}

export function summarizeWeeklyWorkouts(
  workouts: WorkoutRecord[],
  referenceDate: string,
  goalSessions = 3
): WeeklyWorkoutSummary {
  const { start, end, days } = getWeekRangeMonSun(referenceDate);
  const inWeek = workouts.filter((w) => !w.deletedAt && w.date >= start && w.date <= end);

  const byDay = new Map<string, { minutes: number; sessions: number }>();
  for (const d of days) byDay.set(d, { minutes: 0, sessions: 0 });

  let totalMinutes = 0;
  let totalDistanceM = 0;
  for (const w of inWeek) {
    totalMinutes += w.durationMin;
    totalDistanceM += w.distanceM ?? 0;
    const entry = byDay.get(w.date);
    if (entry) {
      entry.minutes += w.durationMin;
      entry.sessions += 1;
    }
  }

  return {
    weekStart: start,
    weekEnd: end,
    sessions: inWeek.length,
    totalMinutes,
    totalDistanceM,
    goalSessions,
    dailyMinutes: days.map((date) => ({
      date,
      minutes: byDay.get(date)?.minutes ?? 0,
      sessions: byDay.get(date)?.sessions ?? 0,
    })),
  };
}

/**
 * Unified chronological Linimasa item (.kala core differentiator)
 */
export type TimelineModule = 'keuangan' | 'olahraga' | 'catatan' | 'habit' | 'buku' | 'agenda';

export interface TimelineItem {
  id: string;
  module: TimelineModule;
  date: string;
  time: string; // HH:mm
  sortKey: string;
  title: string;
  subtitle: string;
  rightText: string;
  tone?: 'positive' | 'negative' | 'neutral';
  route: string;
}

function extractLocalTime(iso: string, fallback = '09:00'): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return fallback;
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(dt);
  } catch {
    return fallback;
  }
}

export function extractLocalDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).formatToParts(dt);
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return iso.slice(0, 10);
  }
}

export function buildDailyTimeline(params: {
  date: string;
  transactions: TransactionRecord[];
  categoryNames: Map<string, string>;
  workouts: WorkoutRecord[];
  notes: NoteRecord[];
  habits: HabitRecord[];
  habitLogs: HabitLogRecord[];
  books: BookRecord[];
  readingLogs: ReadingLogRecord[];
  events: EventRecord[];
}): TimelineItem[] {
  const { date, transactions, categoryNames, workouts, notes, habits, habitLogs, books, readingLogs, events } = params;
  const items: TimelineItem[] = [];

  for (const tx of transactions) {
    if (tx.deletedAt || tx.date !== date) continue;
    const cat = categoryNames.get(tx.categoryId) ?? 'Lainnya';
    const time = tx.time || extractLocalTime(tx.createdAt, '12:00');
    items.push({
      id: `tx-${tx.id}`,
      module: 'keuangan',
      date,
      time,
      sortKey: `${time}-${tx.createdAt}`,
      title: tx.note.trim() || cat,
      subtitle: tx.type === 'income' ? `Pemasukan · ${cat}` : cat,
      rightText: `${tx.type === 'income' ? '+' : '-'}${formatRupiah(tx.amount)}`,
      tone: tx.type === 'income' ? 'positive' : 'neutral',
      route: '/keuangan',
    });
  }

  for (const w of workouts) {
    if (w.deletedAt || w.date !== date) continue;
    const time = w.time || extractLocalTime(w.createdAt, '07:00');
    const km = w.distanceM ? ` · ${(w.distanceM / 1000).toFixed(1).replace('.', ',')} km` : '';
    items.push({
      id: `wo-${w.id}`,
      module: 'olahraga',
      date,
      time,
      sortKey: `${time}-${w.createdAt}`,
      title: w.sport,
      subtitle: `${w.durationMin} menit${km}${w.note ? ` · ${w.note}` : ''}`,
      rightText: `${w.durationMin} mnt`,
      tone: 'neutral',
      route: '/kesehatan',
    });
  }

  const habitMap = new Map(habits.map((h) => [h.id, h]));
  for (const log of habitLogs) {
    if (log.deletedAt || log.date !== date) continue;
    const h = habitMap.get(log.habitId);
    if (!h || h.deletedAt) continue;
    const time = extractLocalTime(log.createdAt, '20:00');
    items.push({
      id: `hb-${log.id}`,
      module: 'habit',
      date,
      time,
      sortKey: `${time}-${log.createdAt}`,
      title: h.name,
      subtitle: 'Kebiasaan selesai',
      rightText: 'Selesai',
      tone: 'positive',
      route: '/kebiasaan',
    });
  }

  const bookMap = new Map(books.map((b) => [b.id, b]));
  for (const rl of readingLogs) {
    if (rl.deletedAt || rl.date !== date) continue;
    const book = bookMap.get(rl.bookId);
    if (!book || book.deletedAt) continue;
    const time = rl.time || extractLocalTime(rl.createdAt, '15:00');
    const pct = calculateBookPercent(rl.page, book.totalPages);
    items.push({
      id: `rd-${rl.id}`,
      module: 'buku',
      date,
      time,
      sortKey: `${time}-${rl.createdAt}`,
      title: book.title,
      subtitle: `Halaman ${rl.page} dari ${book.totalPages} (${pct}%)`,
      rightText: `Hal ${rl.page}`,
      tone: 'neutral',
      route: '/buku',
    });
  }

  for (const n of notes) {
    if (n.deletedAt || n.archived) continue;
    const noteDate = extractLocalDate(n.updatedAt || n.createdAt);
    if (noteDate !== date) continue;
    const time = extractLocalTime(n.updatedAt || n.createdAt, '10:00');
    items.push({
      id: `nt-${n.id}`,
      module: 'catatan',
      date,
      time,
      sortKey: `${time}-${n.updatedAt}`,
      title: n.title.trim() || 'Catatan tanpa judul',
      subtitle: n.body.trim().slice(0, 72) || 'Catatan pribadi',
      rightText: n.pinned ? 'Disematkan' : 'Catatan',
      tone: 'neutral',
      route: '/catatan',
    });
  }

  for (const ev of events) {
    if (ev.deletedAt) continue;
    const evDate = extractLocalDate(ev.startAt);
    if (evDate !== date) continue;
    const time = extractLocalTime(ev.startAt, '09:00');
    items.push({
      id: `ev-${ev.id}`,
      module: 'agenda',
      date,
      time,
      sortKey: `${time}-${ev.startAt}`,
      title: ev.title,
      subtitle: ev.location ? `Agenda · ${ev.location}` : 'Agenda terjadwal',
      rightText: time,
      tone: 'neutral',
      route: '/agenda',
    });
  }

  // Sort newest first per PRD 6.2
  return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
}
