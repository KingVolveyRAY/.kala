import type { SyncEntityName, UserProfile } from '@shared/schemas';
import { api } from './api';
import { clearAllEntityTables, db, getEntityTable, requestPersistentStorage } from './db';
import { seedPreviewData } from './seed-preview';

export type AppMode = 'preview' | 'account';
export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncStateSnapshot {
  mode: AppMode;
  user: UserProfile | null;
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

type Listener = (snap: SyncStateSnapshot) => void;
const listeners = new Set<Listener>();

let state: SyncStateSnapshot = {
  mode: 'preview',
  user: null,
  status: 'local',
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null,
};

let syncInFlight: Promise<void> | null = null;
let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function notify() {
  for (const fn of listeners) fn({ ...state });
}

export function subscribeSyncState(fn: Listener): () => void {
  listeners.add(fn);
  fn({ ...state });
  return () => listeners.delete(fn);
}

export function getSyncState(): SyncStateSnapshot {
  return { ...state };
}

async function refreshPendingCount(): Promise<number> {
  const count = await db.outbox.count();
  state.pendingCount = count;
  return count;
}

/**
 * Initializes local-first storage at app boot.
 * - Keeps offline signed-in users working seamlessly without network (PRD 6.1)
 * - Falls back to Mode Pratinjau with local sample data for first-time visitors
 */
export async function bootstrapLocalSession(): Promise<void> {
  await requestPersistentStorage();

  const [modeMeta, userMeta, lastSyncedMeta, previewSeeded] = await Promise.all([
    db.meta.get('mode'),
    db.meta.get('user'),
    db.meta.get('lastSyncedAt'),
    db.meta.get('previewSeeded'),
  ]);

  const savedMode = (modeMeta?.value as AppMode | undefined) || 'preview';
  const savedUser = (userMeta?.value as UserProfile | undefined) || null;

  if (savedMode === 'account' && savedUser) {
    state = {
      mode: 'account',
      user: savedUser,
      status: navigator.onLine ? 'syncing' : 'offline',
      pendingCount: await db.outbox.count(),
      lastSyncedAt: (lastSyncedMeta?.value as string | undefined) || null,
      lastError: null,
    };
    notify();

    if (navigator.onLine) {
      // Refresh profile & sync in background without blocking offline render
      try {
        const res = await api.session();
        if (res.user) {
          state.user = res.user;
          await db.meta.put({ key: 'user', value: res.user });
          await syncNow();
        } else {
          state.status = 'local';
          state.lastError = 'Sesi akun berakhir. Masuk kembali untuk menyinkronkan.';
          notify();
        }
      } catch {
        state.status = navigator.onLine ? 'local' : 'offline';
        notify();
      }
    }
    return;
  }

  // First visit or preview mode: check if an existing browser cookie session exists when online
  if (navigator.onLine && !previewSeeded?.value) {
    try {
      const res = await api.session();
      if (res.user) {
        await enterAccountMode(res.user);
        return;
      }
    } catch {
      // Not logged in -> enter preview mode
    }
  }

  if (!previewSeeded?.value) {
    await seedPreviewData();
  }

  state = {
    mode: 'preview',
    user: null,
    status: 'local',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  notify();
}

/**
 * Transitions cleanly into authenticated account mode:
 * Per PRD 6.1, sample preview data is NEVER carried over into the real account.
 */
export async function enterAccountMode(user: UserProfile): Promise<void> {
  await clearAllEntityTables();
  await db.meta.put({ key: 'mode', value: 'account' });
  await db.meta.put({ key: 'user', value: user });
  await db.meta.delete('cursor');
  await db.meta.delete('previewSeeded');

  state = {
    mode: 'account',
    user,
    status: navigator.onLine ? 'syncing' : 'offline',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  notify();

  if (navigator.onLine) {
    await syncNow();
  }
}

export async function switchToPreviewMode(): Promise<void> {
  await seedPreviewData();
  state = {
    mode: 'preview',
    user: null,
    status: 'local',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  notify();
}

export async function updateCachedProfile(user: UserProfile): Promise<void> {
  state.user = user;
  await db.meta.put({ key: 'user', value: user });
  notify();
}

export async function logoutAccount(): Promise<void> {
  try {
    if (navigator.onLine) {
      await api.logout();
    }
  } catch {
    // Still wipe local device data per PRD 6.1
  }
  await seedPreviewData();
  await db.meta.delete('featurePrefs');
  state = {
    mode: 'preview',
    user: null,
    status: 'local',
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null,
  };
  notify();
}

export interface LocalMutationReceipt<T> {
  entity: SyncEntityName;
  id: string;
  mutationId: string | null;
  previous: T | null;
}

/**
 * Local-first write: saves immediately to IndexedDB, queues outbox mutation in account mode,
 * and schedules background sync. Returns a receipt to power 5-second Undo (PRD 6.3).
 */
export async function upsertLocalEntity<T extends { id: string; createdAt?: string; updatedAt?: string; deletedAt?: string | null }>(
  entity: SyncEntityName,
  record: T
): Promise<LocalMutationReceipt<T>> {
  const table = getEntityTable(entity) as unknown as {
    get: (id: string) => Promise<T | undefined>;
    put: (item: T) => Promise<string>;
  };

  const now = new Date().toISOString();
  const previous = (await table.get(record.id)) ?? null;
  const fullRecord: T = {
    ...record,
    createdAt: record.createdAt || previous?.createdAt || now,
    updatedAt: now,
    deletedAt: null,
  };

  let mutationId: string | null = null;

  await db.transaction('rw', [db.outbox, getEntityTable(entity)], async () => {
    await table.put(fullRecord);
    if (state.mode === 'account') {
      mutationId = crypto.randomUUID();
      await db.outbox.put({
        mutationId,
        entity,
        op: 'upsert',
        data: fullRecord as unknown as Record<string, unknown>,
        clientUpdatedAt: now,
        createdAt: now,
      });
    }
  });

  await refreshPendingCount();
  if (state.mode === 'account') {
    state.status = navigator.onLine ? 'local' : 'offline';
    notify();
    scheduleSync();
  }

  return { entity, id: record.id, mutationId, previous };
}

export async function softDeleteLocalEntity(entity: SyncEntityName, id: string): Promise<void> {
  const table = getEntityTable(entity) as unknown as {
    get: (id: string) => Promise<Record<string, unknown> | undefined>;
    put: (item: Record<string, unknown>) => Promise<string>;
  };

  const now = new Date().toISOString();
  const existing = await table.get(id);
  if (!existing) return;

  const tombstoned = { ...existing, deletedAt: now, updatedAt: now };

  await db.transaction('rw', [db.outbox, getEntityTable(entity)], async () => {
    await table.put(tombstoned);
    if (state.mode === 'account') {
      await db.outbox.put({
        mutationId: crypto.randomUUID(),
        entity,
        op: 'delete',
        data: { id },
        clientUpdatedAt: now,
        createdAt: now,
      });
    }
  });

  await refreshPendingCount();
  if (state.mode === 'account') {
    state.status = navigator.onLine ? 'local' : 'offline';
    notify();
    scheduleSync();
  }
}

/**
 * Undo a Quick Record action within 5 seconds (PRD 6.3).
 */
export async function undoLocalMutation<T extends { id: string }>(
  receipt: LocalMutationReceipt<T>
): Promise<void> {
  const table = getEntityTable(receipt.entity) as unknown as {
    delete: (id: string) => Promise<void>;
    put: (item: T) => Promise<string>;
  };

  const pendingStillInOutbox = receipt.mutationId ? await db.outbox.get(receipt.mutationId) : undefined;

  if (pendingStillInOutbox && receipt.mutationId) {
    await db.transaction('rw', [db.outbox, getEntityTable(receipt.entity)], async () => {
      await db.outbox.delete(receipt.mutationId!);
      if (receipt.previous) {
        await table.put(receipt.previous);
      } else {
        await table.delete(receipt.id);
      }
    });
    await refreshPendingCount();
    notify();
    return;
  }

  // Already synced to server -> push inverse operation
  if (receipt.previous) {
    await upsertLocalEntity(receipt.entity, receipt.previous);
  } else {
    await softDeleteLocalEntity(receipt.entity, receipt.id);
  }
}

export function scheduleSync(delayMs = 450): void {
  if (state.mode !== 'account' || !navigator.onLine) return;
  if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
  syncDebounceTimer = setTimeout(() => {
    void syncNow();
  }, delayMs);
}

export async function syncNow(): Promise<void> {
  if (state.mode !== 'account') return;
  if (!navigator.onLine) {
    state.status = 'offline';
    await refreshPendingCount();
    notify();
    return;
  }

  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    state.status = 'syncing';
    state.lastError = null;
    notify();

    try {
      // 1. Push outbox mutations in FIFO order
      const queued = await db.outbox.orderBy('createdAt').toArray();
      if (queued.length > 0) {
        const res = await api.syncPush(
          queued.map((m) => ({
            mutationId: m.mutationId,
            entity: m.entity,
            op: m.op,
            clientUpdatedAt: m.clientUpdatedAt,
            data: m.data,
          }))
        );

        const rejectedIds = new Set(res.rejected.map((r) => r.mutationId));
        const processedIds = queued
          .map((m) => m.mutationId)
          .filter((id) => !rejectedIds.has(id));

        if (processedIds.length > 0) {
          await db.outbox.bulkDelete(processedIds);
        }
      }

      // 2. Pull incremental server changes
      const cursorMeta = await db.meta.get('cursor');
      const currentCursor = (cursorMeta?.value as string | undefined) || null;
      const pulled = await api.syncPull(currentCursor);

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
          db.meta,
        ],
        async () => {
          const ch = pulled.changes;
          if (ch.category.length) await db.categories.bulkPut(ch.category);
          if (ch.transaction.length) await db.transactions.bulkPut(ch.transaction);
          if (ch.budget.length) await db.budgets.bulkPut(ch.budget);
          if (ch.workout.length) await db.workouts.bulkPut(ch.workout);
          if (ch.workoutGoal.length) await db.workoutGoals.bulkPut(ch.workoutGoal);
          if (ch.event.length) await db.events.bulkPut(ch.event);
          if (ch.note.length) await db.notes.bulkPut(ch.note);
          if (ch.habit.length) await db.habits.bulkPut(ch.habit);
          if (ch.habitLog.length) await db.habitLogs.bulkPut(ch.habitLog);
          if (ch.book.length) await db.books.bulkPut(ch.book);
          if (ch.readingLog.length) await db.readingLogs.bulkPut(ch.readingLog);
          if (ch.importantInfo.length) await db.importantInfos.bulkPut(ch.importantInfo);
          if (ch.menstrualLog?.length) await db.menstrualLogs.bulkPut(ch.menstrualLog);
          if (ch.vitalityLog?.length) await db.vitalityLogs.bulkPut(ch.vitalityLog);
          await db.meta.put({ key: 'cursor', value: pulled.cursor });
          await db.meta.put({ key: 'lastSyncedAt', value: pulled.cursor });
        }
      );

      const remaining = await refreshPendingCount();
      state.lastSyncedAt = pulled.cursor;
      state.status = remaining === 0 ? 'synced' : 'local';
      notify();
    } catch (err) {
      await refreshPendingCount();
      if (!navigator.onLine) {
        state.status = 'offline';
      } else {
        state.status = 'error';
        state.lastError = err instanceof Error ? err.message : 'Gagal menyinkronkan';
      }
      notify();
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

/**
 * Attaches global online/offline listeners for automatic offline -> online sync (PRD 7).
 */
export function attachNetworkSyncListeners(): () => void {
  const onOnline = () => {
    if (state.mode === 'account') {
      void syncNow();
    }
  };
  const onOffline = () => {
    if (state.mode === 'account') {
      state.status = 'offline';
      notify();
    }
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible' && state.mode === 'account' && navigator.onLine) {
      void syncNow();
    }
  };

  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
