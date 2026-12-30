import 'dotenv/config';
import crypto from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { getPrisma } from '../server/db';
import { applySyncMutations, pullSyncChanges } from '../server/sync';

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)('Neon Postgres Sync Idempotency, User Isolation & Note Conflict Copy (PRD 7 & 12)', () => {
  const prisma = getPrisma();
  const createdUserIds: string[] = [];

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
  });

  it('prevents duplicate inserts on retried mutationId, isolates users, and preserves note conflicts', async () => {
    const userA = await prisma.user.create({
      data: { email: `iso-a-${Date.now()}@kala.test`, name: 'User A', passwordHash: 'x' },
    });
    const userB = await prisma.user.create({
      data: { email: `iso-b-${Date.now()}@kala.test`, name: 'User B', passwordHash: 'x' },
    });
    createdUserIds.push(userA.id, userB.id);

    const catId = crypto.randomUUID();
    const txId = crypto.randomUUID();
    const mut1 = crypto.randomUUID();
    const mut2 = crypto.randomUUID();

    // 1. Push category + transaction for User A
    const firstPush = await applySyncMutations(prisma, userA.id, [
      {
        mutationId: mut1,
        entity: 'category',
        op: 'upsert',
        data: { id: catId, name: 'Makanan', type: 'expense', icon: 'utensils' },
      },
      {
        mutationId: mut2,
        entity: 'transaction',
        op: 'upsert',
        data: { id: txId, type: 'expense', amount: 25000, categoryId: catId, date: '2026-12-31', note: 'Nasi padang' },
      },
    ]);
    expect(firstPush.applied).toBe(2);
    expect(firstPush.rejected).toHaveLength(0);

    // 2. Retry exact same mutationId -> idempotent skip, zero duplicates
    const retryPush = await applySyncMutations(prisma, userA.id, [
      {
        mutationId: mut2,
        entity: 'transaction',
        op: 'upsert',
        data: { id: txId, type: 'expense', amount: 25000, categoryId: catId, date: '2026-12-31', note: 'Nasi padang' },
      },
    ]);
    expect(retryPush.applied).toBe(0);
    expect(retryPush.skippedDuplicate).toBe(1);

    // 3. Strict User Isolation: User B cannot pull User A's data OR overwrite User A's record ID
    const pullB = await pullSyncChanges(prisma, userB.id, null);
    expect(pullB.changes.transaction).toHaveLength(0);

    const hijackAttempt = await applySyncMutations(prisma, userB.id, [
      {
        mutationId: crypto.randomUUID(),
        entity: 'transaction',
        op: 'upsert',
        data: { id: txId, type: 'expense', amount: 999999, categoryId: catId, date: '2026-12-31', note: 'Hijack' },
      },
    ]);
    expect(hijackAttempt.applied).toBe(0);
    expect(hijackAttempt.rejected).toHaveLength(1);
    expect(hijackAttempt.rejected[0].reason).toBe('FORBIDDEN_OWNER');

    // 4. Note conflict copy: stale client edit creates a conflict copy instead of losing data
    const noteId = crypto.randomUUID();
    await applySyncMutations(prisma, userA.id, [
      {
        mutationId: crypto.randomUUID(),
        entity: 'note',
        op: 'upsert',
        data: { id: noteId, title: 'Rencana', body: 'Versi terbaru dari HP', color: 'default', pinned: false, archived: false },
      },
    ]);

    const staleTime = new Date(Date.now() - 60_000).toISOString();
    const conflictRes = await applySyncMutations(prisma, userA.id, [
      {
        mutationId: crypto.randomUUID(),
        entity: 'note',
        op: 'upsert',
        clientUpdatedAt: staleTime,
        data: { id: noteId, title: 'Rencana', body: 'Versi lama offline laptop', color: 'default', pinned: false, archived: false },
      },
    ]);
    expect(conflictRes.conflictCopies).toBe(1);

    const pullA = await pullSyncChanges(prisma, userA.id, null);
    expect(pullA.changes.note).toHaveLength(2);
    expect(pullA.changes.note.some((n) => n.title.includes('Salinan konflik'))).toBe(true);
  }, 20_000);
});
