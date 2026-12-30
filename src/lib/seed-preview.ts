import { addDays } from '@shared/calculations';
import { db, clearAllEntityTables } from './db';
import { combineDateTimeToIso, todayDateKey } from './dates';

export const DEFAULT_LOCAL_CATEGORIES = [
  { name: 'Makanan', type: 'expense' as const, icon: 'utensils' },
  { name: 'Transportasi', type: 'expense' as const, icon: 'bus' },
  { name: 'Kuliah', type: 'expense' as const, icon: 'graduation-cap' },
  { name: 'Hiburan', type: 'expense' as const, icon: 'film' },
  { name: 'Tagihan', type: 'expense' as const, icon: 'receipt' },
  { name: 'Lainnya', type: 'expense' as const, icon: 'tag' },
  { name: 'Uang Saku', type: 'income' as const, icon: 'wallet' },
  { name: 'Gaji & Honor', type: 'income' as const, icon: 'briefcase' },
];

/**
 * Seeds realistic Indonesian sample data strictly for local Mode Pratinjau.
 * Per PRD 6.1, this data is wiped before signing in or registering an account.
 */
export async function seedPreviewData(): Promise<void> {
  await clearAllEntityTables();

  const today = todayDateKey();
  const yest = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const tomorrow = addDays(today, 1);
  const month = today.slice(0, 7);
  const nowIso = new Date().toISOString();

  const catIds = {
    makanan: crypto.randomUUID(),
    transport: crypto.randomUUID(),
    kuliah: crypto.randomUUID(),
    hiburan: crypto.randomUUID(),
    tagihan: crypto.randomUUID(),
    lainnya: crypto.randomUUID(),
    uangSaku: crypto.randomUUID(),
    gaji: crypto.randomUUID(),
  };

  const categories = [
    { id: catIds.makanan, name: 'Makanan', type: 'expense' as const, icon: 'utensils', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.transport, name: 'Transportasi', type: 'expense' as const, icon: 'bus', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.kuliah, name: 'Kuliah', type: 'expense' as const, icon: 'graduation-cap', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.hiburan, name: 'Hiburan', type: 'expense' as const, icon: 'film', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.tagihan, name: 'Tagihan', type: 'expense' as const, icon: 'receipt', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.lainnya, name: 'Lainnya', type: 'expense' as const, icon: 'tag', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.uangSaku, name: 'Uang Saku', type: 'income' as const, icon: 'wallet', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: catIds.gaji, name: 'Gaji & Honor', type: 'income' as const, icon: 'briefcase', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
  ];

  const transactions = [
    {
      id: crypto.randomUUID(),
      type: 'expense' as const,
      amount: 30000,
      categoryId: catIds.makanan,
      date: today,
      time: '12:20',
      note: 'Makan siang warteg dan buah',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      type: 'expense' as const,
      amount: 15000,
      categoryId: catIds.transport,
      date: today,
      time: '08:15',
      note: 'KRL ke kampus',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      type: 'expense' as const,
      amount: 42000,
      categoryId: catIds.makanan,
      date: yest,
      time: '13:00',
      note: 'Soto ayam dan kopi susu',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      type: 'expense' as const,
      amount: 35000,
      categoryId: catIds.kuliah,
      date: yest,
      time: '10:15',
      note: 'Cetak bahan presentasi',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      type: 'income' as const,
      amount: 450000,
      categoryId: catIds.gaji,
      date: twoDaysAgo,
      time: '16:00',
      note: 'Honor asisten praktikum',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const budgets = [
    {
      id: crypto.randomUUID(),
      month,
      amount: 2000000,
      categoryId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const workouts = [
    {
      id: crypto.randomUUID(),
      sport: 'Lari sore',
      durationMin: 30,
      distanceM: 3800,
      date: today,
      time: '17:20',
      note: 'Pace santai keliling taman',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      sport: 'Latihan kekuatan',
      durationMin: 40,
      distanceM: null,
      date: twoDaysAgo,
      time: '06:45',
      note: 'Push-up, plank, dan squat',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const workoutGoals = [
    {
      id: crypto.randomUUID(),
      sessionsPerWeek: 3,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const events = [
    {
      id: crypto.randomUUID(),
      title: 'Diskusi proyek aplikasi',
      startAt: combineDateTimeToIso(today, '15:30'),
      endAt: combineDateTimeToIso(today, '16:30'),
      location: 'Perpustakaan lantai 2',
      remindAt: combineDateTimeToIso(today, '15:00'),
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      title: 'Evaluasi anggaran bulanan',
      startAt: combineDateTimeToIso(tomorrow, '19:30'),
      endAt: combineDateTimeToIso(tomorrow, '20:15'),
      location: 'Rumah',
      remindAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const notes = [
    {
      id: crypto.randomUUID(),
      title: 'Ringkasan fokus pekan ini',
      body: '1. Rampungkan rancangan basis data.\n2. Jaga pengeluaran makan di bawah Rp50.000 per hari.\n3. Selesaikan bab 4 Laskar Pelangi sebelum akhir pekan.',
      color: 'catatan' as const,
      pinned: true,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: crypto.randomUUID(),
      title: 'Daftar belanja mingguan',
      body: 'Telur, oat, pisang, sabun cuci, dan buku tulis polos.',
      color: 'default' as const,
      pinned: false,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const h1 = crypto.randomUUID();
  const h2 = crypto.randomUUID();
  const h3 = crypto.randomUUID();
  const habits = [
    { id: h1, name: 'Minum air 2 liter', icon: 'droplets', activeDays: [1, 2, 3, 4, 5, 6, 7], createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: h2, name: 'Baca 15 menit', icon: 'book-open', activeDays: [1, 2, 3, 4, 5, 6, 7], createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: h3, name: 'Peregangan pagi', icon: 'sun', activeDays: [1, 2, 3, 4, 5], createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
  ];

  const habitLogs = [
    { id: crypto.randomUUID(), habitId: h1, date: today, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), habitId: h1, date: yest, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), habitId: h1, date: twoDaysAgo, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), habitId: h2, date: yest, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), habitId: h2, date: twoDaysAgo, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), habitId: h3, date: today, createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
  ];

  const bookId1 = crypto.randomUUID();
  const bookId2 = crypto.randomUUID();
  const books = [
    {
      id: bookId1,
      title: 'Laskar Pelangi',
      author: 'Andrea Hirata',
      totalPages: 240,
      currentPage: 84,
      status: 'reading' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
    {
      id: bookId2,
      title: 'Filosofi Teras',
      author: 'Henry Manampiring',
      totalPages: 312,
      currentPage: 312,
      status: 'finished' as const,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    },
  ];

  const readingLogs = [
    { id: crypto.randomUUID(), bookId: bookId1, page: 84, date: today, time: '14:10', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
    { id: crypto.randomUUID(), bookId: bookId1, page: 70, date: yest, time: '21:05', createdAt: nowIso, updatedAt: nowIso, deletedAt: null },
  ];

  await db.transaction(
    'rw',
    [
      db.categories,
      db.transactions,
      db.budgets,
      db.workouts,
      db.workoutGoals,
      db.events,
      db.notes,
      db.habits,
      db.habitLogs,
      db.books,
      db.readingLogs,
      db.meta,
    ],
    async () => {
      await db.categories.bulkPut(categories);
      await db.transactions.bulkPut(transactions);
      await db.budgets.bulkPut(budgets);
      await db.workouts.bulkPut(workouts);
      await db.workoutGoals.bulkPut(workoutGoals);
      await db.events.bulkPut(events);
      await db.notes.bulkPut(notes);
      await db.habits.bulkPut(habits);
      await db.habitLogs.bulkPut(habitLogs);
      await db.books.bulkPut(books);
      await db.readingLogs.bulkPut(readingLogs);
      await db.meta.put({ key: 'mode', value: 'preview' });
      await db.meta.put({ key: 'previewSeeded', value: true });
      await db.meta.delete('cursor');
      await db.meta.delete('user');
    }
  );
}
