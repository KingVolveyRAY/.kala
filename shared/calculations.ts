import type {
  BookRecord,
  BudgetRecord,
  EventRecord,
  HabitLogRecord,
  HabitRecord,
  MenstrualLogRecord,
  NoteRecord,
  ReadingLogRecord,
  TransactionRecord,
  VitalityLogRecord,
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

/**
 * Compute day difference (b - a) in whole days between two YYYY-MM-DD keys.
 */
export function diffDays(startKey: string, endKey: string): number {
  const a = parseDateKey(startKey).getTime();
  const b = parseDateKey(endKey).getTime();
  return Math.round((b - a) / 86_400_000);
}

/**
 * Opt-in Menstrual Cycle Analysis & Predictions (Private Women's Health Module)
 */
export interface MenstrualEpisode {
  startDate: string;
  endDate: string;
  durationDays: number;
  cycleLengthFromPrev: number | null;
}

export type MenstrualPhase = 'menstruasi' | 'folikular' | 'masa-subur' | 'luteal' | 'belum-ada-data';

export interface MenstrualCycleSummary {
  episodes: MenstrualEpisode[];
  averageCycleLength: number;
  averagePeriodLength: number;
  lastPeriodStart: string | null;
  nextPeriodStart: string | null;
  nextPeriodEnd: string | null;
  daysUntilNextPeriod: number | null;
  ovulationDate: string | null;
  fertileStart: string | null;
  fertileEnd: string | null;
  currentCycleDay: number | null;
  currentPhase: MenstrualPhase;
  predictedPeriodDates: string[];
  fertileDates: string[];
}

export function analyzeMenstrualCycles(
  logs: Pick<MenstrualLogRecord, 'date' | 'deletedAt'>[],
  referenceDate: string
): MenstrualCycleSummary {
  const sortedDates = Array.from(
    new Set(logs.filter((l) => !l.deletedAt).map((l) => l.date))
  ).sort();

  if (sortedDates.length === 0) {
    return {
      episodes: [],
      averageCycleLength: 28,
      averagePeriodLength: 5,
      lastPeriodStart: null,
      nextPeriodStart: null,
      nextPeriodEnd: null,
      daysUntilNextPeriod: null,
      ovulationDate: null,
      fertileStart: null,
      fertileEnd: null,
      currentCycleDay: null,
      currentPhase: 'belum-ada-data',
      predictedPeriodDates: [],
      fertileDates: [],
    };
  }

  // Group dates separated by <= 2 days into contiguous period episodes
  const rawEpisodes: { startDate: string; endDate: string; durationDays: number }[] = [];
  for (const date of sortedDates) {
    const prev = rawEpisodes[rawEpisodes.length - 1];
    if (!prev || diffDays(prev.endDate, date) > 2) {
      rawEpisodes.push({ startDate: date, endDate: date, durationDays: 1 });
    } else {
      prev.endDate = date;
      prev.durationDays = diffDays(prev.startDate, date) + 1;
    }
  }

  const episodes: MenstrualEpisode[] = rawEpisodes.map((ep, idx) => {
    const cycleLengthFromPrev =
      idx > 0 ? diffDays(rawEpisodes[idx - 1].startDate, ep.startDate) : null;
    return { ...ep, cycleLengthFromPrev };
  });

  const validCycleGaps = episodes
    .map((e) => e.cycleLengthFromPrev)
    .filter((gap): gap is number => gap !== null && gap >= 18 && gap <= 50);

  const averageCycleLength =
    validCycleGaps.length > 0
      ? Math.round(validCycleGaps.reduce((s, v) => s + v, 0) / validCycleGaps.length)
      : 28;

  const validDurations = episodes
    .map((e) => e.durationDays)
    .filter((d) => d >= 1 && d <= 12);

  const averagePeriodLength =
    validDurations.length > 0
      ? Math.max(3, Math.min(8, Math.round(validDurations.reduce((s, v) => s + v, 0) / validDurations.length)))
      : 5;

  const latest = episodes[episodes.length - 1];
  const lastPeriodStart = latest.startDate;
  const nextPeriodStart = addDays(lastPeriodStart, averageCycleLength);
  const nextPeriodEnd = addDays(nextPeriodStart, averagePeriodLength - 1);
  const daysUntilNextPeriod = diffDays(referenceDate, nextPeriodStart);

  const ovulationDate = addDays(nextPeriodStart, -14);
  const fertileStart = addDays(ovulationDate, -4);
  const fertileEnd = addDays(ovulationDate, 1);

  const loggedSet = new Set(sortedDates);
  const cycleDayRaw = diffDays(lastPeriodStart, referenceDate) + 1;
  const currentCycleDay = cycleDayRaw >= 1 ? cycleDayRaw : null;

  let currentPhase: MenstrualPhase = 'luteal';
  if (loggedSet.has(referenceDate) || (currentCycleDay !== null && currentCycleDay <= averagePeriodLength && referenceDate <= latest.endDate)) {
    currentPhase = 'menstruasi';
  } else if (referenceDate >= fertileStart && referenceDate <= fertileEnd) {
    currentPhase = 'masa-subur';
  } else if (referenceDate < fertileStart) {
    currentPhase = 'folikular';
  } else {
    currentPhase = 'luteal';
  }

  // Build next 2 predicted cycles & fertile windows for monthly calendar shading
  const predictedPeriodDates: string[] = [];
  const fertileDates: string[] = [];
  for (let c = 1; c <= 2; c++) {
    const start = addDays(lastPeriodStart, averageCycleLength * c);
    for (let d = 0; d < averagePeriodLength; d++) {
      const dk = addDays(start, d);
      if (!loggedSet.has(dk)) predictedPeriodDates.push(dk);
    }
    const ov = addDays(start, -14);
    for (let d = -4; d <= 1; d++) {
      const fk = addDays(ov, d);
      if (!loggedSet.has(fk)) fertileDates.push(fk);
    }
  }

  return {
    episodes: [...episodes].reverse(), // newest first for display
    averageCycleLength,
    averagePeriodLength,
    lastPeriodStart,
    nextPeriodStart,
    nextPeriodEnd,
    daysUntilNextPeriod,
    ovulationDate,
    fertileStart,
    fertileEnd,
    currentCycleDay,
    currentPhase,
    predictedPeriodDates,
    fertileDates,
  };
}

/**
 * Opt-in Vitality & Strength Tracker Summary (Equal Men's / Performance Wellness Module)
 */
export interface VitalityWeekSummary {
  weekStart: string;
  weekEnd: string;
  loggedDays: number;
  avgEnergy: number;
  avgSleepHours: number;
  avgWaterGlasses: number;
  avgRecovery: number;
  vitalityScore: number; // 0..100
  streakDays: number;
  dailyBars: { date: string; score: number; energy: number; water: number; sleepHours: number; focus: string }[];
  recentPRs: { date: string; focus: string; pr: string }[];
}

export function computeDailyVitalityScore(
  log: Pick<VitalityLogRecord, 'energyLevel' | 'sleepMinutes' | 'waterGlasses' | 'recoveryScore'>
): number {
  const energyPct = Math.min(1, Math.max(0, log.energyLevel / 5));
  const sleepPct = Math.min(1, Math.max(0, log.sleepMinutes / 480)); // 8h = 100%
  const waterPct = Math.min(1, Math.max(0, log.waterGlasses / 8)); // 8 glasses = 100%
  const recPct = Math.min(1, Math.max(0, log.recoveryScore / 5));
  return Math.round(energyPct * 30 + sleepPct * 30 + waterPct * 20 + recPct * 20);
}

export function summarizeVitalityWeek(
  logs: VitalityLogRecord[],
  referenceDate: string
): VitalityWeekSummary {
  const active = logs.filter((l) => !l.deletedAt);
  const byDate = new Map(active.map((l) => [l.date, l]));
  const { start, end, days } = getWeekRangeMonSun(referenceDate);
  const inWeek = active.filter((l) => l.date >= start && l.date <= end);

  const count = inWeek.length;
  const avgEnergy = count ? Number((inWeek.reduce((s, l) => s + l.energyLevel, 0) / count).toFixed(1)) : 0;
  const avgSleepHours = count
    ? Number((inWeek.reduce((s, l) => s + l.sleepMinutes / 60, 0) / count).toFixed(1))
    : 0;
  const avgWaterGlasses = count
    ? Number((inWeek.reduce((s, l) => s + l.waterGlasses, 0) / count).toFixed(1))
    : 0;
  const avgRecovery = count
    ? Number((inWeek.reduce((s, l) => s + l.recoveryScore, 0) / count).toFixed(1))
    : 0;

  const vitalityScore = count
    ? Math.round(inWeek.reduce((s, l) => s + computeDailyVitalityScore(l), 0) / count)
    : 0;

  // Consecutive check-in streak up to referenceDate (allowing today to be pending)
  let streakDays = 0;
  let cursor = referenceDate;
  for (let i = 0; i < 365; i++) {
    if (byDate.has(cursor)) {
      streakDays += 1;
    } else if (i > 0) {
      break;
    }
    cursor = addDays(cursor, -1);
  }

  const dailyBars = days.map((date) => {
    const entry = byDate.get(date);
    return {
      date,
      score: entry ? computeDailyVitalityScore(entry) : 0,
      energy: entry?.energyLevel ?? 0,
      water: entry?.waterGlasses ?? 0,
      sleepHours: entry ? Number((entry.sleepMinutes / 60).toFixed(1)) : 0,
      focus: entry?.trainingFocus ?? '',
    };
  });

  const recentPRs = active
    .filter((l) => l.prHighlight.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)
    .map((l) => ({ date: l.date, focus: l.trainingFocus || 'Latihan', pr: l.prHighlight.trim() }));

  return {
    weekStart: start,
    weekEnd: end,
    loggedDays: count,
    avgEnergy,
    avgSleepHours,
    avgWaterGlasses,
    avgRecovery,
    vitalityScore,
    streakDays,
    dailyBars,
    recentPRs,
  };
}
