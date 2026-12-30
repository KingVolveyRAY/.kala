import type { GenderPreference, SyncMutation, SyncPullPayload, UserProfile } from '@shared/schemas';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'Permintaan gagal', res.status);
  }
  return data as T;
}

export const api = {
  register(payload: {
    email: string;
    name: string;
    password: string;
    timezone?: string;
    gender?: GenderPreference;
    enableMenstrualCalendar?: boolean;
    enableVitalityTracker?: boolean;
  }) {
    return request<{ user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<{ user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return request<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  },

  session() {
    return request<{ user: UserProfile | null }>('/auth/session', { method: 'GET' });
  },

  me() {
    return request<{ user: UserProfile }>('/me', { method: 'GET' });
  },

  updateMe(payload: {
    name?: string;
    timezone?: string;
    gender?: GenderPreference;
    enableMenstrualCalendar?: boolean;
    enableVitalityTracker?: boolean;
  }) {
    return request<{ user: UserProfile }>('/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteMe() {
    return request<{ ok: boolean }>('/me', { method: 'DELETE' });
  },

  syncPush(mutations: SyncMutation[]) {
    return request<{
      applied: number;
      skippedDuplicate: number;
      conflictCopies: number;
      rejected: { mutationId: string; reason: string }[];
      cursor: string;
    }>('/sync/push', {
      method: 'POST',
      body: JSON.stringify({ mutations }),
    });
  },

  syncPull(cursor?: string | null) {
    const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
    return request<SyncPullPayload>(`/sync/pull${qs}`, { method: 'GET' });
  },

  exportAll() {
    return request<Record<string, unknown>>('/export', { method: 'GET' });
  },

  subscribePush(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
    return request<{ ok: boolean }>('/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(sub),
    });
  },
};
