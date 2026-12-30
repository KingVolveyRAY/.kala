import { Dexie, type EntityTable } from 'dexie';
import type {
  BookRecord,
  BudgetRecord,
  CategoryRecord,
  EventRecord,
  HabitLogRecord,
  HabitRecord,
  ImportantInfoRecord,
  MenstrualLogRecord,
  NoteRecord,
  ReadingLogRecord,
  SyncEntityName,
  TransactionRecord,
  VitalityLogRecord,
  WorkoutGoalRecord,
  WorkoutRecord,
} from '@shared/schemas';

export interface OutboxMutation {
  mutationId: string;
  entity: SyncEntityName;
  op: 'upsert' | 'delete';
  data: Record<string, unknown>;
  clientUpdatedAt: string;
  createdAt: string;
}

export interface MetaItem {
  key: string;
  value: unknown;
}

class KalaDatabase extends Dexie {
  categories!: EntityTable<CategoryRecord, 'id'>;
  transactions!: EntityTable<TransactionRecord, 'id'>;
  budgets!: EntityTable<BudgetRecord, 'id'>;
  workouts!: EntityTable<WorkoutRecord, 'id'>;
  workoutGoals!: EntityTable<WorkoutGoalRecord, 'id'>;
  events!: EntityTable<EventRecord, 'id'>;
  notes!: EntityTable<NoteRecord, 'id'>;
  habits!: EntityTable<HabitRecord, 'id'>;
  habitLogs!: EntityTable<HabitLogRecord, 'id'>;
  books!: EntityTable<BookRecord, 'id'>;
  readingLogs!: EntityTable<ReadingLogRecord, 'id'>;
  importantInfos!: EntityTable<ImportantInfoRecord, 'id'>;
  menstrualLogs!: EntityTable<MenstrualLogRecord, 'id'>;
  vitalityLogs!: EntityTable<VitalityLogRecord, 'id'>;
  outbox!: EntityTable<OutboxMutation, 'mutationId'>;
  meta!: EntityTable<MetaItem, 'key'>;

  constructor() {
    super('kala-local-db');
    this.version(1).stores({
      categories: 'id, type, updatedAt, deletedAt',
      transactions: 'id, date, type, categoryId, updatedAt, deletedAt',
      budgets: 'id, month, categoryId, updatedAt, deletedAt',
      workouts: 'id, date, updatedAt, deletedAt',
      workoutGoals: 'id, updatedAt, deletedAt',
      events: 'id, startAt, updatedAt, deletedAt',
      notes: 'id, pinned, archived, updatedAt, deletedAt',
      habits: 'id, updatedAt, deletedAt',
      habitLogs: 'id, habitId, date, [habitId+date], updatedAt, deletedAt',
      books: 'id, status, updatedAt, deletedAt',
      readingLogs: 'id, bookId, date, updatedAt, deletedAt',
      importantInfos: 'id, updatedAt, deletedAt',
      outbox: 'mutationId, entity, createdAt',
      meta: 'key',
    });
    this.version(2).stores({
      categories: 'id, type, updatedAt, deletedAt',
      transactions: 'id, date, type, categoryId, updatedAt, deletedAt',
      budgets: 'id, month, categoryId, updatedAt, deletedAt',
      workouts: 'id, date, updatedAt, deletedAt',
      workoutGoals: 'id, updatedAt, deletedAt',
      events: 'id, startAt, updatedAt, deletedAt',
      notes: 'id, pinned, archived, updatedAt, deletedAt',
      habits: 'id, updatedAt, deletedAt',
      habitLogs: 'id, habitId, date, [habitId+date], updatedAt, deletedAt',
      books: 'id, status, updatedAt, deletedAt',
      readingLogs: 'id, bookId, date, updatedAt, deletedAt',
      importantInfos: 'id, updatedAt, deletedAt',
      menstrualLogs: 'id, date, updatedAt, deletedAt',
      vitalityLogs: 'id, date, updatedAt, deletedAt',
      outbox: 'mutationId, entity, createdAt',
      meta: 'key',
    });
  }
}

export const db = new KalaDatabase();

export function getEntityTable(entity: SyncEntityName) {
  switch (entity) {
    case 'category':
      return db.categories;
    case 'transaction':
      return db.transactions;
    case 'budget':
      return db.budgets;
    case 'workout':
      return db.workouts;
    case 'workoutGoal':
      return db.workoutGoals;
    case 'event':
      return db.events;
    case 'note':
      return db.notes;
    case 'habit':
      return db.habits;
    case 'habitLog':
      return db.habitLogs;
    case 'book':
      return db.books;
    case 'readingLog':
      return db.readingLogs;
    case 'importantInfo':
      return db.importantInfos;
    case 'menstrualLog':
      return db.menstrualLogs;
    case 'vitalityLog':
      return db.vitalityLogs;
  }
}

export async function clearAllEntityTables(): Promise<void> {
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
      db.importantInfos,
      db.menstrualLogs,
      db.vitalityLogs,
      db.outbox,
    ],
    async () => {
      await Promise.all([
        db.categories.clear(),
        db.transactions.clear(),
        db.budgets.clear(),
        db.workouts.clear(),
        db.workoutGoals.clear(),
        db.events.clear(),
        db.notes.clear(),
        db.habits.clear(),
        db.habitLogs.clear(),
        db.books.clear(),
        db.readingLogs.clear(),
        db.importantInfos.clear(),
        db.menstrualLogs.clear(),
        db.vitalityLogs.clear(),
        db.outbox.clear(),
      ]);
    }
  );
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const persisted = await navigator.storage.persisted();
      if (!persisted) {
        await navigator.storage.persist();
      }
    }
  } catch {
    // Non-critical if browser denies or lacks API
  }
}
