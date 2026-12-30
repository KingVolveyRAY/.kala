import { useLiveQuery } from 'dexie-react-hooks';
import type { GenderPreference } from '@shared/schemas';
import { api } from './api';
import { db } from './db';
import { updateCachedProfile, type SyncStateSnapshot } from './sync-engine';

export interface FeaturePreferences {
  gender: GenderPreference;
  enableMenstrualCalendar: boolean;
  enableVitalityTracker: boolean;
}

export const DEFAULT_FEATURE_PREFERENCES: FeaturePreferences = {
  gender: 'unspecified',
  enableMenstrualCalendar: false,
  enableVitalityTracker: false,
};

const META_KEY = 'featurePrefs';

function normalizePrefs(raw: unknown): FeaturePreferences {
  if (!raw || typeof raw !== 'object') return DEFAULT_FEATURE_PREFERENCES;
  const obj = raw as Partial<FeaturePreferences>;
  const gender: GenderPreference =
    obj.gender === 'female' || obj.gender === 'male' ? obj.gender : 'unspecified';
  return {
    gender,
    enableMenstrualCalendar: Boolean(obj.enableMenstrualCalendar),
    enableVitalityTracker: Boolean(obj.enableVitalityTracker),
  };
}

/**
 * Reactive hook returning active opt-in module flags.
 * - Strictly defaults to BOTH modules OFF (`false`) until user opts in via Masuk or Pengaturan.
 * - Reads from authenticated profile in Account mode, or local Dexie meta in Preview mode.
 */
export function useFeaturePreferences(sync: SyncStateSnapshot): FeaturePreferences {
  const localMeta = useLiveQuery(() => db.meta.get(META_KEY), [], undefined);

  if (sync.mode === 'account' && sync.user) {
    return {
      gender: sync.user.gender ?? 'unspecified',
      enableMenstrualCalendar: Boolean(sync.user.enableMenstrualCalendar),
      enableVitalityTracker: Boolean(sync.user.enableVitalityTracker),
    };
  }

  return normalizePrefs(localMeta?.value);
}

/**
 * Saves preferences locally first (instant UI response) and persists to Neon Postgres
 * when authenticated and online.
 */
export async function saveFeaturePreferences(
  sync: SyncStateSnapshot,
  patch: Partial<FeaturePreferences>
): Promise<FeaturePreferences> {
  if (sync.mode === 'account' && sync.user) {
    const next: FeaturePreferences = {
      gender: patch.gender ?? sync.user.gender ?? 'unspecified',
      enableMenstrualCalendar:
        patch.enableMenstrualCalendar ?? Boolean(sync.user.enableMenstrualCalendar),
      enableVitalityTracker:
        patch.enableVitalityTracker ?? Boolean(sync.user.enableVitalityTracker),
    };

    const optimisticUser = { ...sync.user, ...next };
    await updateCachedProfile(optimisticUser);
    await db.meta.put({ key: META_KEY, value: next });

    if (navigator.onLine) {
      const res = await api.updateMe(next);
      await updateCachedProfile(res.user);
      return {
        gender: res.user.gender,
        enableMenstrualCalendar: res.user.enableMenstrualCalendar,
        enableVitalityTracker: res.user.enableVitalityTracker,
      };
    }

    return next;
  }

  const existing = await db.meta.get(META_KEY);
  const current = normalizePrefs(existing?.value);
  const next: FeaturePreferences = {
    gender: patch.gender ?? current.gender,
    enableMenstrualCalendar: patch.enableMenstrualCalendar ?? current.enableMenstrualCalendar,
    enableVitalityTracker: patch.enableVitalityTracker ?? current.enableVitalityTracker,
  };
  await db.meta.put({ key: META_KEY, value: next });
  return next;
}

export async function resetLocalFeaturePreferences(): Promise<void> {
  await db.meta.delete(META_KEY);
}
