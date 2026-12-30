import crypto from 'node:crypto';
import { Hono } from 'hono';
import { metric } from '@vercel/functions';
import { getPrisma } from './db.js';
import {
  checkAuthRateLimit,
  clearSessionCookies,
  getAuthenticatedUserId,
  hashPassword,
  issueSessionCookies,
  verifyCsrfOrigin,
  verifyPassword,
} from './auth.js';
import { applySyncMutations, pullSyncChanges } from './sync.js';
import {
  loginSchema,
  pushSubscribeSchema,
  registerSchema,
  syncPushSchema,
  updateProfileSchema,
  type GenderPreference,
} from '../shared/schemas.js';

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  timezone: true,
  gender: true,
  enableMenstrualCalendar: true,
  enableVitalityTracker: true,
} as const;

function serializeUser(u: {
  id: string;
  email: string;
  name: string;
  timezone: string;
  gender: string;
  enableMenstrualCalendar: boolean;
  enableVitalityTracker: boolean;
}) {
  const gender: GenderPreference =
    u.gender === 'female' || u.gender === 'male' ? u.gender : 'unspecified';
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    timezone: u.timezone,
    gender,
    enableMenstrualCalendar: Boolean(u.enableMenstrualCalendar),
    enableVitalityTracker: Boolean(u.enableVitalityTracker),
  };
}

const DEFAULT_CATEGORIES = [
  { name: 'Makanan', type: 'expense', icon: 'utensils' },
  { name: 'Transportasi', type: 'expense', icon: 'bus' },
  { name: 'Kuliah', type: 'expense', icon: 'graduation-cap' },
  { name: 'Hiburan', type: 'expense', icon: 'film' },
  { name: 'Tagihan', type: 'expense', icon: 'receipt' },
  { name: 'Lainnya', type: 'expense', icon: 'tag' },
  { name: 'Uang Saku', type: 'income', icon: 'wallet' },
  { name: 'Gaji & Honor', type: 'income', icon: 'briefcase' },
] as const;

export const app = new Hono().basePath('/api/v1');

// Security headers & CSRF guard
app.use('*', async (c, next) => {
  if (!verifyCsrfOrigin(c)) {
    return c.json({ error: 'Permintaan lintas origin ditolak' }, 403);
  }
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

app.get('/health', (c) => {
  return c.json({ ok: true, service: 'kala-api', version: '1.0.0' });
});

app.post('/auth/register', async (c) => {
  const startedAt = performance.now();
  const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!checkAuthRateLimit(`reg:${ip}`, 10, 15 * 60 * 1000)) {
    metric('kala.auth.register', 1, { outcome: 'rate_limited' });
    return c.json({ error: 'Terlalu banyak percobaan pendaftaran. Coba beberapa menit lagi.' }, 429);
  }

  try {
    const body = await c.req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      metric('kala.auth.register', 1, { outcome: 'invalid' });
      return c.json({ error: parsed.error.issues[0]?.message || 'Data tidak valid' }, 400);
    }

    const prisma = getPrisma();
    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      metric('kala.auth.register', 1, { outcome: 'duplicate' });
      return c.json({ error: 'Email sudah terdaftar. Silakan masuk ke akun Anda.' }, 409);
    }

    const passwordHash = hashPassword(parsed.data.password);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: parsed.data.email,
          name: parsed.data.name,
          passwordHash,
          timezone: parsed.data.timezone,
          gender: parsed.data.gender,
          enableMenstrualCalendar: parsed.data.enableMenstrualCalendar,
          enableVitalityTracker: parsed.data.enableVitalityTracker,
        },
        select: USER_SELECT,
      });

      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((cat) => ({
          id: crypto.randomUUID(),
          userId: created.id,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
        })),
      });

      await tx.workoutGoal.create({
        data: {
          id: crypto.randomUUID(),
          userId: created.id,
          sessionsPerWeek: 3,
        },
      });

      return created;
    });

    issueSessionCookies(c, user.id);
    metric('kala.auth.register', 1, { outcome: 'success' });
    return c.json({ user: serializeUser(user) }, 201);
  } catch (err) {
    console.error('[auth/register] failed:', err instanceof Error ? err.message : 'unknown');
    metric('kala.auth.register', 1, { outcome: 'error' });
    return c.json({ error: 'Gagal mendaftarkan akun. Coba lagi.' }, 500);
  } finally {
    metric('kala.auth.register_duration_ms', performance.now() - startedAt);
  }
});

app.post('/auth/login', async (c) => {
  const startedAt = performance.now();
  const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!checkAuthRateLimit(`login:${ip}`, 20, 10 * 60 * 1000)) {
    metric('kala.auth.login', 1, { outcome: 'rate_limited' });
    return c.json({ error: 'Terlalu banyak percobaan masuk. Coba beberapa menit lagi.' }, 429);
  }

  try {
    const body = await c.req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      metric('kala.auth.login', 1, { outcome: 'invalid' });
      return c.json({ error: 'Email atau kata sandi tidak valid' }, 400);
    }

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { ...USER_SELECT, passwordHash: true, deletedAt: true },
    });

    if (!user || user.deletedAt || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      metric('kala.auth.login', 1, { outcome: 'unauthorized' });
      return c.json({ error: 'Email atau kata sandi salah' }, 401);
    }

    issueSessionCookies(c, user.id);
    metric('kala.auth.login', 1, { outcome: 'success' });
    return c.json({
      user: serializeUser(user),
    });
  } catch (err) {
    console.error('[auth/login] failed:', err instanceof Error ? err.message : 'unknown');
    metric('kala.auth.login', 1, { outcome: 'error' });
    return c.json({ error: 'Gagal masuk. Coba lagi.' }, 500);
  } finally {
    metric('kala.auth.login_duration_ms', performance.now() - startedAt);
  }
});

app.post('/auth/refresh', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Sesi berakhir' }, 401);

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: USER_SELECT,
  });
  if (!user) {
    clearSessionCookies(c);
    return c.json({ error: 'Pengguna tidak ditemukan' }, 401);
  }
  issueSessionCookies(c, user.id);
  return c.json({ user: serializeUser(user) });
});

app.post('/auth/logout', (c) => {
  clearSessionCookies(c);
  return c.json({ ok: true });
});

app.get('/auth/session', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ user: null });

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: USER_SELECT,
  });
  if (!user) {
    clearSessionCookies(c);
    return c.json({ user: null });
  }
  return c.json({ user: serializeUser(user) });
});

app.get('/me', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: USER_SELECT,
  });
  if (!user) {
    clearSessionCookies(c);
    return c.json({ error: 'Akun tidak ditemukan' }, 401);
  }
  return c.json({ user: serializeUser(user) });
});

app.patch('/me', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  const body = await c.req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Data profil tidak valid' }, 400);
  }

  const prisma = getPrisma();
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.timezone !== undefined ? { timezone: parsed.data.timezone } : {}),
      ...(parsed.data.gender !== undefined ? { gender: parsed.data.gender } : {}),
      ...(parsed.data.enableMenstrualCalendar !== undefined
        ? { enableMenstrualCalendar: parsed.data.enableMenstrualCalendar }
        : {}),
      ...(parsed.data.enableVitalityTracker !== undefined
        ? { enableVitalityTracker: parsed.data.enableVitalityTracker }
        : {}),
    },
    select: USER_SELECT,
  });

  return c.json({ user: serializeUser(user) });
});

app.delete('/me', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  const prisma = getPrisma();
  await prisma.user.delete({ where: { id: userId } });
  clearSessionCookies(c);
  return c.json({ ok: true });
});

app.post('/sync/push', async (c) => {
  const startedAt = performance.now();
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  try {
    const body = await c.req.json();
    const parsed = syncPushSchema.safeParse(body);
    if (!parsed.success) {
      metric('kala.sync.push', 1, { outcome: 'invalid' });
      return c.json({ error: 'Payload sinkronisasi tidak valid' }, 400);
    }

    const prisma = getPrisma();
    const result = await applySyncMutations(prisma, userId, parsed.data.mutations);
    metric('kala.sync.push', 1, { outcome: 'success' });
    metric('kala.sync.batch_size', parsed.data.mutations.length);
    return c.json(result);
  } catch (err) {
    console.error('[sync/push] failed:', err instanceof Error ? err.message : 'unknown');
    metric('kala.sync.push', 1, { outcome: 'error' });
    return c.json({ error: 'Gagal menyinkronkan perubahan' }, 500);
  } finally {
    metric('kala.sync.push_duration_ms', performance.now() - startedAt);
  }
});

app.get('/sync/pull', async (c) => {
  const startedAt = performance.now();
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  try {
    const cursor = c.req.query('cursor');
    const prisma = getPrisma();
    const payload = await pullSyncChanges(prisma, userId, cursor);
    metric('kala.sync.pull', 1, { outcome: 'success' });
    return c.json(payload);
  } catch (err) {
    console.error('[sync/pull] failed:', err instanceof Error ? err.message : 'unknown');
    metric('kala.sync.pull', 1, { outcome: 'error' });
    return c.json({ error: 'Gagal menarik pembaruan' }, 500);
  } finally {
    metric('kala.sync.pull_duration_ms', performance.now() - startedAt);
  }
});

app.get('/export', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  try {
    const prisma = getPrisma();
    const [user, snapshot] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true, timezone: true, createdAt: true },
      }),
      pullSyncChanges(prisma, userId, null),
    ]);

    metric('kala.export.requested', 1, { outcome: 'success' });
    return c.json({
      exportedAt: new Date().toISOString(),
      app: '.kala',
      user,
      data: snapshot.changes,
    });
  } catch (err) {
    console.error('[export] failed:', err instanceof Error ? err.message : 'unknown');
    metric('kala.export.requested', 1, { outcome: 'error' });
    return c.json({ error: 'Gagal mengekspor data' }, 500);
  }
});

app.post('/push/subscribe', async (c) => {
  const userId = getAuthenticatedUserId(c);
  if (!userId) return c.json({ error: 'Belum masuk' }, 401);

  const body = await c.req.json();
  const parsed = pushSubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Langganan Web Push tidak valid' }, 400);
  }

  const prisma = getPrisma();
  await prisma.pushSubscription.upsert({
    where: { endpoint: parsed.data.endpoint },
    create: {
      userId,
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
    },
    update: {
      userId,
      keys: parsed.data.keys,
      deletedAt: null,
    },
  });

  return c.json({ ok: true });
});
