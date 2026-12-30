import crypto from 'node:crypto';
import { argon2id } from '@noble/hashes/argon2';
import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

export const ACCESS_COOKIE = 'kala_access';
export const REFRESH_COOKIE = 'kala_refresh';

const ACCESS_TTL_SEC = 60 * 30; // 30 minutes
const REFRESH_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET environment variable must be at least 32 characters');
  }
  return secret;
}

/**
 * Argon2id password hashing (PRD Section 12).
 * Uses @noble/hashes pure JS/TS Argon2id for 100% cross-platform reliability on Windows + Vercel Linux.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = argon2id(password, salt, {
    t: 2,
    m: 19456, // 19 MiB (OWASP recommended floor)
    p: 1,
    dkLen: 32,
  });
  return `argon2id$v=19$m=19456,t=2,p=1$${salt.toString('base64url')}$${Buffer.from(hash).toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 5 || parts[0] !== 'argon2id') return false;
  const paramsPart = parts[2];
  const salt = Buffer.from(parts[3], 'base64url');
  const expected = Buffer.from(parts[4], 'base64url');

  const paramMap = Object.fromEntries(
    paramsPart.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k, Number(v)];
    })
  );

  const computed = Buffer.from(
    argon2id(password, salt, {
      m: paramMap.m || 19456,
      t: paramMap.t || 2,
      p: paramMap.p || 1,
      dkLen: expected.length,
    })
  );

  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

interface SessionPayload {
  sub: string;
  typ: 'access' | 'refresh';
  iat: number;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string, expectedType: 'access' | 'refresh'): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (parsed.typ !== expectedType) return null;
    if (typeof parsed.sub !== 'string' || !parsed.sub) return null;
    if (Math.floor(Date.now() / 1000) >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isSecureRequest(c: Context): boolean {
  const proto = c.req.header('x-forwarded-proto');
  if (proto === 'https') return true;
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') return true;
  return c.req.url.startsWith('https://');
}

export function issueSessionCookies(c: Context, userId: string): void {
  const now = Math.floor(Date.now() / 1000);
  const secure = isSecureRequest(c);

  const access = signToken({ sub: userId, typ: 'access', iat: now, exp: now + ACCESS_TTL_SEC });
  const refresh = signToken({ sub: userId, typ: 'refresh', iat: now, exp: now + REFRESH_TTL_SEC });

  setCookie(c, ACCESS_COOKIE, access, {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    path: '/',
    maxAge: ACCESS_TTL_SEC,
  });

  setCookie(c, REFRESH_COOKIE, refresh, {
    httpOnly: true,
    secure,
    sameSite: 'Lax',
    path: '/',
    maxAge: REFRESH_TTL_SEC,
  });
}

export function clearSessionCookies(c: Context): void {
  const secure = isSecureRequest(c);
  deleteCookie(c, ACCESS_COOKIE, { path: '/', secure, sameSite: 'Lax' });
  deleteCookie(c, REFRESH_COOKIE, { path: '/', secure, sameSite: 'Lax' });
}

export function getAuthenticatedUserId(c: Context): string | null {
  const access = getCookie(c, ACCESS_COOKIE);
  if (access) {
    const payload = verifyToken(access, 'access');
    if (payload) return payload.sub;
  }

  const refresh = getCookie(c, REFRESH_COOKIE);
  if (refresh) {
    const payload = verifyToken(refresh, 'refresh');
    if (payload) {
      issueSessionCookies(c, payload.sub);
      return payload.sub;
    }
  }

  return null;
}

/**
 * CSRF protection via strict Origin / Host validation on mutating requests.
 */
export function verifyCsrfOrigin(c: Context): boolean {
  const method = c.req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  const origin = c.req.header('origin');
  if (!origin) {
    // Allow non-browser / same-site fetch without origin if sec-fetch-site isn't cross-site
    const sfs = c.req.header('sec-fetch-site');
    return !sfs || sfs === 'same-origin' || sfs === 'same-site' || sfs === 'none';
  }

  const host = c.req.header('x-forwarded-host') || c.req.header('host') || '';
  try {
    const parsedOrigin = new URL(origin);
    if (host && parsedOrigin.host === host) return true;
    const allowedOrigin = process.env.APP_ORIGIN;
    if (allowedOrigin && origin === allowedOrigin) return true;
    if (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Lightweight sliding-window rate limiter for auth endpoints.
 */
const rateBuckets = new Map<string, number[]>();

export function checkAuthRateLimit(key: string, maxRequests = 15, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= maxRequests) {
    rateBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return true;
}
