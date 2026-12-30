import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD');
export const monthStringSchema = z.string().regex(/^\d{4}-\d{2}$/, 'Format bulan harus YYYY-MM');
export const timeStringSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, 'Format jam harus HH:mm')
  .nullable()
  .optional();

export const genderPreferenceSchema = z.enum(['unspecified', 'female', 'male']);
export type GenderPreference = z.infer<typeof genderPreferenceSchema>;

// --- Auth & User ---
export const registerSchema = z.object({
  email: z.string().trim().email('Email tidak valid').max(120).toLowerCase(),
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(128),
  timezone: z.string().min(1).max(60).optional().default('Asia/Jakarta'),
  gender: genderPreferenceSchema.optional().default('unspecified'),
  enableMenstrualCalendar: z.boolean().optional().default(false),
  enableVitalityTracker: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email tidak valid').toLowerCase(),
  password: z.string().min(1, 'Kata sandi wajib diisi').max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80).optional(),
  timezone: z.string().trim().min(1).max(60).optional(),
  gender: genderPreferenceSchema.optional(),
  enableMenstrualCalendar: z.boolean().optional(),
  enableVitalityTracker: z.boolean().optional(),
});

// --- Base sync fields ---
const baseEntityFields = {
  id: uuidSchema,
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
  deletedAt: z.string().datetime().nullable().optional(),
};

// --- Entities ---
export const categorySchema = z.object({
  ...baseEntityFields,
  name: z.string().trim().min(1).max(50),
  type: z.enum(['expense', 'income']),
  icon: z.string().trim().min(1).max(40).default('tag'),
});

export const transactionSchema = z.object({
  ...baseEntityFields,
  type: z.enum(['expense', 'income']),
  amount: z.number().int().positive('Nominal harus bilangan bulat positif'),
  categoryId: uuidSchema,
  date: dateStringSchema,
  time: timeStringSchema,
  note: z.string().max(300).default(''),
});

export const budgetSchema = z.object({
  ...baseEntityFields,
  month: monthStringSchema,
  amount: z.number().int().positive('Anggaran harus bilangan bulat positif'),
  categoryId: uuidSchema.nullable().optional(),
});

export const workoutSchema = z.object({
  ...baseEntityFields,
  sport: z.string().trim().min(1).max(60),
  durationMin: z.number().int().positive().max(1440),
  distanceM: z.number().int().nonnegative().max(500_000).nullable().optional(),
  date: dateStringSchema,
  time: timeStringSchema,
  note: z.string().max(300).default(''),
});

export const workoutGoalSchema = z.object({
  ...baseEntityFields,
  sessionsPerWeek: z.number().int().min(1).max(21),
});

export const eventSchema = z.object({
  ...baseEntityFields,
  title: z.string().trim().min(1).max(140),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().nullable().optional(),
  location: z.string().max(160).default(''),
  remindAt: z.string().datetime().nullable().optional(),
});

export const noteColorSchema = z.enum(['default', 'keuangan', 'olahraga', 'buku', 'habit', 'agenda', 'catatan']);

export const noteSchema = z.object({
  ...baseEntityFields,
  title: z.string().max(160).default(''),
  body: z.string().max(50_000).default(''),
  color: noteColorSchema.default('default'),
  pinned: z.boolean().default(false),
  archived: z.boolean().default(false),
});

export const habitSchema = z.object({
  ...baseEntityFields,
  name: z.string().trim().min(1).max(100),
  icon: z.string().trim().min(1).max(40).default('check-circle'),
  activeDays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
});

export const habitLogSchema = z.object({
  ...baseEntityFields,
  habitId: uuidSchema,
  date: dateStringSchema,
});

export const bookStatusSchema = z.enum(['want', 'reading', 'finished']);

export const bookSchema = z
  .object({
    ...baseEntityFields,
    title: z.string().trim().min(1).max(160),
    author: z.string().max(120).default(''),
    totalPages: z.number().int().positive().max(20_000),
    currentPage: z.number().int().nonnegative().max(20_000),
    status: bookStatusSchema.default('reading'),
  })
  .refine((b) => b.currentPage <= b.totalPages, {
    message: 'Halaman sekarang tidak boleh melebihi total halaman',
    path: ['currentPage'],
  });

export const readingLogSchema = z.object({
  ...baseEntityFields,
  bookId: uuidSchema,
  page: z.number().int().nonnegative().max(20_000),
  date: dateStringSchema,
  time: timeStringSchema,
});

export const importantInfoSchema = z.object({
  ...baseEntityFields,
  ciphertext: z.string().min(1).max(100_000),
  iv: z.string().min(1).max(200),
  salt: z.string().min(1).max(200),
});

export const menstrualFlowSchema = z.enum(['spotting', 'light', 'medium', 'heavy']);
export type MenstrualFlow = z.infer<typeof menstrualFlowSchema>;

export const menstrualLogSchema = z.object({
  ...baseEntityFields,
  date: dateStringSchema,
  flow: menstrualFlowSchema.default('medium'),
  symptoms: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  mood: z.string().trim().min(1).max(30).default('tenang'),
  note: z.string().max(400).default(''),
});

export const vitalityLogSchema = z.object({
  ...baseEntityFields,
  date: dateStringSchema,
  energyLevel: z.number().int().min(1).max(5).default(3),
  sleepMinutes: z.number().int().min(0).max(1440).default(450),
  waterGlasses: z.number().int().min(0).max(30).default(0),
  recoveryScore: z.number().int().min(1).max(5).default(3),
  trainingFocus: z.string().max(60).default(''),
  prHighlight: z.string().max(160).default(''),
  note: z.string().max(400).default(''),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url().max(2000),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const syncEntityNameSchema = z.enum([
  'category',
  'transaction',
  'budget',
  'workout',
  'workoutGoal',
  'event',
  'note',
  'habit',
  'habitLog',
  'book',
  'readingLog',
  'importantInfo',
  'menstrualLog',
  'vitalityLog',
]);

export type SyncEntityName = z.infer<typeof syncEntityNameSchema>;

export const syncMutationSchema = z.object({
  mutationId: uuidSchema,
  entity: syncEntityNameSchema,
  op: z.enum(['upsert', 'delete']),
  clientUpdatedAt: z.string().datetime().optional(),
  data: z.record(z.unknown()),
});

export const syncPushSchema = z.object({
  mutations: z.array(syncMutationSchema).max(250),
});

export type CategoryRecord = z.infer<typeof categorySchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type TransactionRecord = z.infer<typeof transactionSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type BudgetRecord = z.infer<typeof budgetSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type WorkoutRecord = z.infer<typeof workoutSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type WorkoutGoalRecord = z.infer<typeof workoutGoalSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type EventRecord = z.infer<typeof eventSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type NoteRecord = z.infer<typeof noteSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type HabitRecord = z.infer<typeof habitSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type HabitLogRecord = z.infer<typeof habitLogSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type BookRecord = z.infer<typeof bookSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type ReadingLogRecord = z.infer<typeof readingLogSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type ImportantInfoRecord = z.infer<typeof importantInfoSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type MenstrualLogRecord = z.infer<typeof menstrualLogSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };
export type VitalityLogRecord = z.infer<typeof vitalityLogSchema> & { createdAt: string; updatedAt: string; deletedAt: string | null };

export type SyncMutation = z.infer<typeof syncMutationSchema>;

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  timezone: string;
  gender: GenderPreference;
  enableMenstrualCalendar: boolean;
  enableVitalityTracker: boolean;
}

export interface SyncPullPayload {
  cursor: string;
  changes: {
    category: CategoryRecord[];
    transaction: TransactionRecord[];
    budget: BudgetRecord[];
    workout: WorkoutRecord[];
    workoutGoal: WorkoutGoalRecord[];
    event: EventRecord[];
    note: NoteRecord[];
    habit: HabitRecord[];
    habitLog: HabitLogRecord[];
    book: BookRecord[];
    readingLog: ReadingLogRecord[];
    importantInfo: ImportantInfoRecord[];
    menstrualLog: MenstrualLogRecord[];
    vitalityLog: VitalityLogRecord[];
  };
}
