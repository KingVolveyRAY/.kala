import crypto from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import {
  bookSchema,
  budgetSchema,
  categorySchema,
  eventSchema,
  habitLogSchema,
  habitSchema,
  importantInfoSchema,
  menstrualLogSchema,
  noteSchema,
  readingLogSchema,
  transactionSchema,
  vitalityLogSchema,
  workoutGoalSchema,
  workoutSchema,
  type MenstrualFlow,
  type SyncMutation,
  type SyncPullPayload,
} from '../shared/schemas.js';

function toIso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

function serializeCommon<T extends { createdAt: Date; updatedAt: Date; deletedAt: Date | null }>(row: T) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: toIso(row.deletedAt),
  };
}

export interface PushSummary {
  applied: number;
  skippedDuplicate: number;
  conflictCopies: number;
  rejected: { mutationId: string; reason: string }[];
  cursor: string;
}

/**
 * Applies a batch of offline-first mutations strictly scoped to `userId`.
 * - Enforces idempotency via ProcessedMutation(mutationId)
 * - Enforces strict userId isolation (cannot modify records owned by another user)
 * - Preserves losing note edits as a conflict copy per PRD Section 7
 */
export async function applySyncMutations(
  prisma: PrismaClient,
  userId: string,
  mutations: SyncMutation[]
): Promise<PushSummary> {
  let applied = 0;
  let skippedDuplicate = 0;
  let conflictCopies = 0;
  const rejected: { mutationId: string; reason: string }[] = [];

  for (const m of mutations) {
    const already = await prisma.processedMutation.findUnique({
      where: { mutationId: m.mutationId },
      select: { mutationId: true },
    });

    if (already) {
      skippedDuplicate += 1;
      continue;
    }

    const now = new Date();
    const recordId = typeof m.data.id === 'string' ? m.data.id : null;
    if (!recordId) {
      rejected.push({ mutationId: m.mutationId, reason: 'Missing entity id' });
      continue;
    }

    try {
      await prisma.$transaction(async (tx) => {
        const isDelete = m.op === 'delete';
        const deletedAt = isDelete ? now : null;

        switch (m.entity) {
          case 'category': {
            const existing = await tx.category.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.category.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = categorySchema.parse(m.data);
              await tx.category.upsert({
                where: { id: p.id },
                create: { id: p.id, userId, name: p.name, type: p.type, icon: p.icon, deletedAt: null },
                update: { name: p.name, type: p.type, icon: p.icon, deletedAt: null, updatedAt: now },
              });
            }
            break;
          }

          case 'transaction': {
            const existing = await tx.transaction.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.transaction.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = transactionSchema.parse(m.data);
              await tx.transaction.upsert({
                where: { id: p.id },
                create: {
                  id: p.id,
                  userId,
                  type: p.type,
                  amount: p.amount,
                  categoryId: p.categoryId,
                  date: p.date,
                  time: p.time ?? null,
                  note: p.note,
                  deletedAt: null,
                },
                update: {
                  type: p.type,
                  amount: p.amount,
                  categoryId: p.categoryId,
                  date: p.date,
                  time: p.time ?? null,
                  note: p.note,
                  deletedAt: null,
                  updatedAt: now,
                },
              });
            }
            break;
          }

          case 'budget': {
            const existing = await tx.budget.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.budget.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = budgetSchema.parse(m.data);
              await tx.budget.upsert({
                where: { id: p.id },
                create: {
                  id: p.id,
                  userId,
                  month: p.month,
                  amount: p.amount,
                  categoryId: p.categoryId ?? null,
                  deletedAt: null,
                },
                update: {
                  month: p.month,
                  amount: p.amount,
                  categoryId: p.categoryId ?? null,
                  deletedAt: null,
                  updatedAt: now,
                },
              });
            }
            break;
          }

          case 'workout': {
            const existing = await tx.workout.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.workout.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = workoutSchema.parse(m.data);
              await tx.workout.upsert({
                where: { id: p.id },
                create: {
                  id: p.id,
                  userId,
                  sport: p.sport,
                  durationMin: p.durationMin,
                  distanceM: p.distanceM ?? null,
                  date: p.date,
                  time: p.time ?? null,
                  note: p.note,
                  deletedAt: null,
                },
                update: {
                  sport: p.sport,
                  durationMin: p.durationMin,
                  distanceM: p.distanceM ?? null,
                  date: p.date,
                  time: p.time ?? null,
                  note: p.note,
                  deletedAt: null,
                  updatedAt: now,
                },
              });
            }
            break;
          }

          case 'workoutGoal': {
            const existing = await tx.workoutGoal.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.workoutGoal.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = workoutGoalSchema.parse(m.data);
              await tx.workoutGoal.upsert({
                where: { id: p.id },
                create: { id: p.id, userId, sessionsPerWeek: p.sessionsPerWeek, deletedAt: null },
                update: { sessionsPerWeek: p.sessionsPerWeek, deletedAt: null, updatedAt: now },
              });
            }
            break;
          }

          case 'event': {
            const existing = await tx.event.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.event.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = eventSchema.parse(m.data);
              await tx.event.upsert({
                where: { id: p.id },
                create: {
                  id: p.id,
                  userId,
                  title: p.title,
                  startAt: new Date(p.startAt),
                  endAt: p.endAt ? new Date(p.endAt) : null,
                  location: p.location,
                  remindAt: p.remindAt ? new Date(p.remindAt) : null,
                  deletedAt: null,
                },
                update: {
                  title: p.title,
                  startAt: new Date(p.startAt),
                  endAt: p.endAt ? new Date(p.endAt) : null,
                  location: p.location,
                  remindAt: p.remindAt ? new Date(p.remindAt) : null,
                  deletedAt: null,
                  updatedAt: now,
                },
              });
            }
            break;
          }

          case 'note': {
            const existing = await tx.note.findUnique({ where: { id: recordId } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.note.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = noteSchema.parse(m.data);
              // PRD Section 7: For notes, preserve losing version as a copy if server received a newer edit first
              if (
                existing &&
                !existing.deletedAt &&
                m.clientUpdatedAt &&
                new Date(m.clientUpdatedAt).getTime() < existing.updatedAt.getTime() &&
                (existing.title !== p.title || existing.body !== p.body)
              ) {
                await tx.note.create({
                  data: {
                    id: crypto.randomUUID(),
                    userId,
                    title: `${p.title || 'Catatan'} (Salinan konflik)`,
                    body: p.body,
                    color: p.color,
                    pinned: false,
                    archived: false,
                  },
                });
                conflictCopies += 1;
              } else {
                await tx.note.upsert({
                  where: { id: p.id },
                  create: {
                    id: p.id,
                    userId,
                    title: p.title,
                    body: p.body,
                    color: p.color,
                    pinned: p.pinned,
                    archived: p.archived,
                    deletedAt: null,
                  },
                  update: {
                    title: p.title,
                    body: p.body,
                    color: p.color,
                    pinned: p.pinned,
                    archived: p.archived,
                    deletedAt: null,
                    updatedAt: now,
                  },
                });
              }
            }
            break;
          }

          case 'habit': {
            const existing = await tx.habit.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.habit.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = habitSchema.parse(m.data);
              await tx.habit.upsert({
                where: { id: p.id },
                create: { id: p.id, userId, name: p.name, icon: p.icon, activeDays: p.activeDays, deletedAt: null },
                update: { name: p.name, icon: p.icon, activeDays: p.activeDays, deletedAt: null, updatedAt: now },
              });
            }
            break;
          }

          case 'habitLog': {
            const existing = await tx.habitLog.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.habitLog.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = habitLogSchema.parse(m.data);
              // Guarantee unique (userId, habitId, date)
              const byPair = await tx.habitLog.findUnique({
                where: { userId_habitId_date: { userId, habitId: p.habitId, date: p.date } },
              });
              if (byPair) {
                await tx.habitLog.update({
                  where: { id: byPair.id },
                  data: { deletedAt: null, updatedAt: now },
                });
              } else {
                await tx.habitLog.upsert({
                  where: { id: p.id },
                  create: { id: p.id, userId, habitId: p.habitId, date: p.date, deletedAt: null },
                  update: { habitId: p.habitId, date: p.date, deletedAt: null, updatedAt: now },
                });
              }
            }
            break;
          }

          case 'book': {
            const existing = await tx.book.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.book.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = bookSchema.parse(m.data);
              await tx.book.upsert({
                where: { id: p.id },
                create: {
                  id: p.id,
                  userId,
                  title: p.title,
                  author: p.author,
                  totalPages: p.totalPages,
                  currentPage: p.currentPage,
                  status: p.status,
                  deletedAt: null,
                },
                update: {
                  title: p.title,
                  author: p.author,
                  totalPages: p.totalPages,
                  currentPage: p.currentPage,
                  status: p.status,
                  deletedAt: null,
                  updatedAt: now,
                },
              });
            }
            break;
          }

          case 'readingLog': {
            const existing = await tx.readingLog.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.readingLog.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = readingLogSchema.parse(m.data);
              await tx.readingLog.upsert({
                where: { id: p.id },
                create: { id: p.id, userId, bookId: p.bookId, page: p.page, date: p.date, time: p.time ?? null, deletedAt: null },
                update: { bookId: p.bookId, page: p.page, date: p.date, time: p.time ?? null, deletedAt: null, updatedAt: now },
              });
            }
            break;
          }

          case 'importantInfo': {
            const existing = await tx.importantInfo.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.importantInfo.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = importantInfoSchema.parse(m.data);
              await tx.importantInfo.upsert({
                where: { id: p.id },
                create: { id: p.id, userId, ciphertext: p.ciphertext, iv: p.iv, salt: p.salt, deletedAt: null },
                update: { ciphertext: p.ciphertext, iv: p.iv, salt: p.salt, deletedAt: null, updatedAt: now },
              });
            }
            break;
          }

          case 'menstrualLog': {
            const existing = await tx.menstrualLog.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.menstrualLog.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = menstrualLogSchema.parse(m.data);
              const byDate = await tx.menstrualLog.findUnique({
                where: { userId_date: { userId, date: p.date } },
              });
              if (byDate) {
                await tx.menstrualLog.update({
                  where: { id: byDate.id },
                  data: {
                    flow: p.flow,
                    symptoms: p.symptoms,
                    mood: p.mood,
                    note: p.note,
                    deletedAt: null,
                    updatedAt: now,
                  },
                });
              } else {
                await tx.menstrualLog.upsert({
                  where: { id: p.id },
                  create: {
                    id: p.id,
                    userId,
                    date: p.date,
                    flow: p.flow,
                    symptoms: p.symptoms,
                    mood: p.mood,
                    note: p.note,
                    deletedAt: null,
                  },
                  update: {
                    date: p.date,
                    flow: p.flow,
                    symptoms: p.symptoms,
                    mood: p.mood,
                    note: p.note,
                    deletedAt: null,
                    updatedAt: now,
                  },
                });
              }
            }
            break;
          }

          case 'vitalityLog': {
            const existing = await tx.vitalityLog.findUnique({ where: { id: recordId }, select: { userId: true } });
            if (existing && existing.userId !== userId) throw new Error('FORBIDDEN_OWNER');
            if (isDelete) {
              if (existing) await tx.vitalityLog.update({ where: { id: recordId }, data: { deletedAt, updatedAt: now } });
            } else {
              const p = vitalityLogSchema.parse(m.data);
              const byDate = await tx.vitalityLog.findUnique({
                where: { userId_date: { userId, date: p.date } },
              });
              if (byDate) {
                await tx.vitalityLog.update({
                  where: { id: byDate.id },
                  data: {
                    energyLevel: p.energyLevel,
                    sleepMinutes: p.sleepMinutes,
                    waterGlasses: p.waterGlasses,
                    recoveryScore: p.recoveryScore,
                    trainingFocus: p.trainingFocus,
                    prHighlight: p.prHighlight,
                    note: p.note,
                    deletedAt: null,
                    updatedAt: now,
                  },
                });
              } else {
                await tx.vitalityLog.upsert({
                  where: { id: p.id },
                  create: {
                    id: p.id,
                    userId,
                    date: p.date,
                    energyLevel: p.energyLevel,
                    sleepMinutes: p.sleepMinutes,
                    waterGlasses: p.waterGlasses,
                    recoveryScore: p.recoveryScore,
                    trainingFocus: p.trainingFocus,
                    prHighlight: p.prHighlight,
                    note: p.note,
                    deletedAt: null,
                  },
                  update: {
                    date: p.date,
                    energyLevel: p.energyLevel,
                    sleepMinutes: p.sleepMinutes,
                    waterGlasses: p.waterGlasses,
                    recoveryScore: p.recoveryScore,
                    trainingFocus: p.trainingFocus,
                    prHighlight: p.prHighlight,
                    note: p.note,
                    deletedAt: null,
                    updatedAt: now,
                  },
                });
              }
            }
            break;
          }
        }

        await tx.processedMutation.create({
          data: {
            mutationId: m.mutationId,
            userId,
            entity: m.entity,
          },
        });
      });

      applied += 1;
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Validation or database error';
      rejected.push({ mutationId: m.mutationId, reason });
    }
  }

  return {
    applied,
    skippedDuplicate,
    conflictCopies,
    rejected,
    cursor: new Date().toISOString(),
  };
}

export async function pullSyncChanges(
  prisma: PrismaClient,
  userId: string,
  cursorIso?: string | null
): Promise<SyncPullPayload> {
  const since = cursorIso ? new Date(cursorIso) : null;
  const validSince = since && !Number.isNaN(since.getTime()) ? since : null;
  const where = validSince ? { userId, updatedAt: { gt: validSince } } : { userId };

  const [
    categories,
    transactions,
    budgets,
    workouts,
    workoutGoals,
    events,
    notes,
    habits,
    habitLogs,
    books,
    readingLogs,
    importantInfos,
    menstrualLogs,
    vitalityLogs,
  ] = await Promise.all([
    prisma.category.findMany({ where }),
    prisma.transaction.findMany({ where }),
    prisma.budget.findMany({ where }),
    prisma.workout.findMany({ where }),
    prisma.workoutGoal.findMany({ where }),
    prisma.event.findMany({ where }),
    prisma.note.findMany({ where }),
    prisma.habit.findMany({ where }),
    prisma.habitLog.findMany({ where }),
    prisma.book.findMany({ where }),
    prisma.readingLog.findMany({ where }),
    prisma.importantInfo.findMany({ where }),
    prisma.menstrualLog.findMany({ where }),
    prisma.vitalityLog.findMany({ where }),
  ]);

  return {
    cursor: new Date().toISOString(),
    changes: {
      category: categories.map((r) => ({ ...serializeCommon(r), type: r.type as 'expense' | 'income' })),
      transaction: transactions.map((r) => ({ ...serializeCommon(r), type: r.type as 'expense' | 'income' })),
      budget: budgets.map((r) => serializeCommon(r)),
      workout: workouts.map((r) => serializeCommon(r)),
      workoutGoal: workoutGoals.map((r) => serializeCommon(r)),
      event: events.map((r) => ({
        ...serializeCommon(r),
        startAt: r.startAt.toISOString(),
        endAt: toIso(r.endAt),
        remindAt: toIso(r.remindAt),
      })),
      note: notes.map((r) => ({
        ...serializeCommon(r),
        color: r.color as 'default' | 'keuangan' | 'olahraga' | 'buku' | 'habit' | 'agenda' | 'catatan',
      })),
      habit: habits.map((r) => serializeCommon(r)),
      habitLog: habitLogs.map((r) => serializeCommon(r)),
      book: books.map((r) => ({ ...serializeCommon(r), status: r.status as 'want' | 'reading' | 'finished' })),
      readingLog: readingLogs.map((r) => serializeCommon(r)),
      importantInfo: importantInfos.map((r) => serializeCommon(r)),
      menstrualLog: menstrualLogs.map((r) => ({
        ...serializeCommon(r),
        flow: r.flow as MenstrualFlow,
      })),
      vitalityLog: vitalityLogs.map((r) => serializeCommon(r)),
    },
  };
}
