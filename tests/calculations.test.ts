import { describe, expect, it } from 'vitest';
import {
  analyzeMenstrualCycles,
  buildDailyTimeline,
  calculateBookPercent,
  calculateHabitStreak,
  clampBookPage,
  computeDailyVitalityScore,
  evaluateMonthlyBudget,
  formatRupiah,
  getWeekRangeMonSun,
  summarizeVitalityWeek,
  summarizeWeeklyWorkouts,
} from '../shared/calculations';
import { hashPassword, verifyPassword } from '../server/auth';
import type { BudgetRecord, TransactionRecord, VitalityLogRecord, WorkoutRecord } from '../shared/schemas';

const now = '2026-12-31T05:00:00.000Z';

describe('Rupiah & Budget Calculations (PRD 6.4)', () => {
  it('formats integer rupiah without spaces and with Indonesian dot separators', () => {
    expect(formatRupiah(45000)).toBe('Rp45.000');
    expect(formatRupiah(2000000)).toBe('Rp2.000.000');
    expect(formatRupiah(0)).toBe('Rp0');
    expect(formatRupiah(-15000)).toBe('-Rp15.000');
  });

  it('triggers warning at 80% and exceeded at 100%', () => {
    const budget: BudgetRecord[] = [
      {
        id: '00000000-0000-4000-8000-000000000001',
        month: '2026-12',
        amount: 1000000,
        categoryId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    ];

    const mkTx = (amount: number, date = '2026-12-10'): TransactionRecord => ({
      id: crypto.randomUUID(),
      type: 'expense',
      amount,
      categoryId: '00000000-0000-4000-8000-000000000010',
      date,
      time: '12:00',
      note: '',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    const ok = evaluateMonthlyBudget([mkTx(500000)], budget, '2026-12');
    expect(ok.level).toBe('ok');
    expect(ok.remaining).toBe(500000);
    expect(ok.percent).toBe(50);

    const warn = evaluateMonthlyBudget([mkTx(800000)], budget, '2026-12');
    expect(warn.level).toBe('warning80');
    expect(warn.percent).toBe(80);

    const over = evaluateMonthlyBudget([mkTx(800000), mkTx(250000)], budget, '2026-12');
    expect(over.level).toBe('exceeded100');
    expect(over.remaining).toBe(-50000);
    expect(over.percent).toBe(105);
  });
});

describe('Habit Streak Calculation (PRD 6.8)', () => {
  it('preserves streak across inactive days and pending today', () => {
    // Active Mon-Fri (1..5), inactive Sat-Sun (6,7)
    // 2026-12-28 = Mon, 2026-12-27 = Sun (off), 2026-12-26 = Sat (off), 2026-12-25 = Fri, 2026-12-24 = Thu
    const habit = { id: 'h1', activeDays: [1, 2, 3, 4, 5] };
    const logs = [
      { habitId: 'h1', date: '2026-12-25', deletedAt: null },
      { habitId: 'h1', date: '2026-12-24', deletedAt: null },
    ];

    // On Monday before checking today, weekend did not break Fri+Thu streak -> 2
    expect(calculateHabitStreak(habit, logs, '2026-12-28')).toBe(2);

    // Once Monday is checked -> 3
    expect(
      calculateHabitStreak(
        habit,
        [...logs, { habitId: 'h1', date: '2026-12-28', deletedAt: null }],
        '2026-12-28'
      )
    ).toBe(3);

    // Missing Friday (active day) breaks streak even if Thu was done
    const missedFri = [{ habitId: 'h1', date: '2026-12-24', deletedAt: null }];
    expect(calculateHabitStreak(habit, missedFri, '2026-12-28')).toBe(0);
  });
});

describe('Book Progress & Clamping (PRD 6.9)', () => {
  it('renders 84 of 240 pages as 35% and clamps currentPage <= totalPages', () => {
    expect(calculateBookPercent(84, 240)).toBe(35);
    expect(calculateBookPercent(240, 240)).toBe(100);
    expect(clampBookPage(300, 240)).toBe(240);
    expect(clampBookPage(-5, 240)).toBe(0);
  });
});

describe('Weekly Workouts Monday-Sunday (PRD 6.5)', () => {
  it('groups workouts Monday through Sunday accurately', () => {
    // 2026-12-31 is Thursday; week is Mon 2026-12-28 .. Sun 2027-01-03
    const range = getWeekRangeMonSun('2026-12-31');
    expect(range.start).toBe('2026-12-28');
    expect(range.end).toBe('2027-01-03');
    expect(range.days).toHaveLength(7);

    const workouts: WorkoutRecord[] = [
      {
        id: '00000000-0000-4000-8000-000000000101',
        sport: 'Lari',
        durationMin: 30,
        distanceM: 4000,
        date: '2026-12-28',
        time: '07:00',
        note: '',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      {
        id: '00000000-0000-4000-8000-000000000102',
        sport: 'Sepeda',
        durationMin: 45,
        distanceM: 12000,
        date: '2026-12-31',
        time: '17:00',
        note: '',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      {
        // Previous Sunday (outside Mon-Sun week)
        id: '00000000-0000-4000-8000-000000000103',
        sport: 'Renang',
        durationMin: 60,
        distanceM: 1000,
        date: '2026-12-27',
        time: '08:00',
        note: '',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    ];

    const summary = summarizeWeeklyWorkouts(workouts, '2026-12-31', 3);
    expect(summary.sessions).toBe(2);
    expect(summary.totalMinutes).toBe(75);
    expect(summary.totalDistanceM).toBe(16000);
  });
});

describe('Unified Daily Timeline (PRD 1 & 6.2)', () => {
  it('merges modules for a given date sorted newest first', () => {
    const items = buildDailyTimeline({
      date: '2026-12-31',
      transactions: [
        {
          id: 't1',
          type: 'expense',
          amount: 20000,
          categoryId: 'c1',
          date: '2026-12-31',
          time: '12:15',
          note: 'Makan siang',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
      ],
      categoryNames: new Map([['c1', 'Makanan']]),
      workouts: [
        {
          id: 'w1',
          sport: 'Lari sore',
          durationMin: 30,
          distanceM: 3500,
          date: '2026-12-31',
          time: '17:30',
          note: '',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        },
      ],
      notes: [],
      habits: [],
      habitLogs: [],
      books: [],
      readingLogs: [],
      events: [],
    });

    expect(items).toHaveLength(2);
    expect(items[0].module).toBe('olahraga'); // 17:30 newest first
    expect(items[1].module).toBe('keuangan'); // 12:15
    expect(items[1].rightText).toBe('-Rp20.000');
  });
});

describe('Argon2id Password Security (PRD 12)', () => {
  it('hashes with Argon2id and verifies matching and non-matching passwords', () => {
    const hashed = hashPassword('rahasia-kala-2026');
    expect(hashed.startsWith('argon2id$')).toBe(true);
    expect(verifyPassword('rahasia-kala-2026', hashed)).toBe(true);
    expect(verifyPassword('kata-sandi-salah', hashed)).toBe(false);
  });
});

describe('Opt-in Menstrual Cycle Analysis', () => {
  it('groups episodes, computes real average cycle length, and predicts next period & ovulation', () => {
    const logs = [
      // Cycle 1: 2026-10-01 .. 2026-10-05 (5 days)
      { date: '2026-10-01', deletedAt: null },
      { date: '2026-10-02', deletedAt: null },
      { date: '2026-10-03', deletedAt: null },
      { date: '2026-10-04', deletedAt: null },
      { date: '2026-10-05', deletedAt: null },
      // Cycle 2: 2026-10-30 .. 2026-11-03 (29-day cycle, 5 days)
      { date: '2026-10-30', deletedAt: null },
      { date: '2026-10-31', deletedAt: null },
      { date: '2026-11-01', deletedAt: null },
      { date: '2026-11-02', deletedAt: null },
      { date: '2026-11-03', deletedAt: null },
    ];

    const summary = analyzeMenstrualCycles(logs, '2026-11-15');
    expect(summary.episodes).toHaveLength(2);
    expect(summary.averageCycleLength).toBe(29);
    expect(summary.averagePeriodLength).toBe(5);
    expect(summary.nextPeriodStart).toBe('2026-11-28');
    expect(summary.ovulationDate).toBe('2026-11-14');
    expect(summary.currentPhase).toBe('masa-subur');
    expect(summary.daysUntilNextPeriod).toBe(13);
  });
});

describe('Opt-in Vitality & Strength Summary', () => {
  it('computes composite daily vitality score and Mon-Sun weekly averages with PRs', () => {
    const perfect = computeDailyVitalityScore({
      energyLevel: 5,
      sleepMinutes: 480,
      waterGlasses: 8,
      recoveryScore: 5,
    });
    expect(perfect).toBe(100);

    const logs: VitalityLogRecord[] = [
      {
        id: '00000000-0000-4000-8000-000000000201',
        date: '2026-12-30',
        energyLevel: 4,
        sleepMinutes: 450,
        waterGlasses: 8,
        recoveryScore: 4,
        trainingFocus: 'Push (Dada & Bahu)',
        prHighlight: 'Bench press 65kg x 8',
        note: '',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      {
        id: '00000000-0000-4000-8000-000000000202',
        date: '2026-12-31',
        energyLevel: 5,
        sleepMinutes: 480,
        waterGlasses: 8,
        recoveryScore: 5,
        trainingFocus: 'Pull (Punggung & Bisep)',
        prHighlight: 'Pull-up 12 rep',
        note: '',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
    ];

    const summary = summarizeVitalityWeek(logs, '2026-12-31');
    expect(summary.loggedDays).toBe(2);
    expect(summary.streakDays).toBe(2);
    expect(summary.avgEnergy).toBe(4.5);
    expect(summary.recentPRs).toHaveLength(2);
    expect(summary.recentPRs[0].pr).toBe('Pull-up 12 rep');
  });
});
