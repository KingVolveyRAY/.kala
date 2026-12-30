import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, Download, LogOut, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import type { GenderPreference } from '@shared/schemas';
import { AliveNavIcon } from '@/components/AliveIcons';
import { api } from '@/lib/api';
import { db } from '@/lib/db';
import { downloadJsonBackup } from '@/lib/csv';
import { saveFeaturePreferences, useFeaturePreferences } from '@/lib/preferences';
import {
  logoutAccount,
  switchToPreviewMode,
  syncNow,
  updateCachedProfile,
  type SyncStateSnapshot,
} from '@/lib/sync-engine';
import type { ThemePreference } from '@/lib/theme';

interface PengaturanPageProps {
  sync: SyncStateSnapshot;
  themePreference: ThemePreference;
  onChangeTheme: (next: ThemePreference) => void;
}

export default function PengaturanPage({
  sync,
  themePreference,
  onChangeTheme,
}: PengaturanPageProps) {
  const navigate = useNavigate();
  const featurePrefs = useFeaturePreferences(sync);
  const [name, setName] = useState(sync.user?.name || '');
  const [timezone, setTimezone] = useState(sync.user?.timezone || 'Asia/Jakarta');
  const [message, setMessage] = useState<string | null>(null);
  const [logoutWarning, setLogoutWarning] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleUpdateFeaturePrefs = async (
    patch: {
      gender?: GenderPreference;
      enableMenstrualCalendar?: boolean;
      enableVitalityTracker?: boolean;
    },
    feedback: string
  ) => {
    setBusy(true);
    setMessage(null);
    try {
      await saveFeaturePreferences(sync, patch);
      setMessage(feedback);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal memperbarui preferensi modul.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sync.mode !== 'account') return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.updateMe({ name: name.trim(), timezone });
      await updateCachedProfile(res.user);
      setMessage('Profil diperbarui.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportAll = async () => {
    setBusy(true);
    try {
      if (sync.mode === 'account' && navigator.onLine) {
        const data = await api.exportAll();
        downloadJsonBackup(data, `kala-backup-${new Date().toISOString().slice(0, 10)}.json`);
      } else {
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
          db.categories.toArray(),
          db.transactions.toArray(),
          db.budgets.toArray(),
          db.workouts.toArray(),
          db.workoutGoals.toArray(),
          db.events.toArray(),
          db.notes.toArray(),
          db.habits.toArray(),
          db.habitLogs.toArray(),
          db.books.toArray(),
          db.readingLogs.toArray(),
          db.importantInfos.toArray(),
          db.menstrualLogs.toArray(),
          db.vitalityLogs.toArray(),
        ]);
        downloadJsonBackup(
          {
            exportedAt: new Date().toISOString(),
            mode: sync.mode,
            data: {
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
            },
          },
          `kala-local-backup-${new Date().toISOString().slice(0, 10)}.json`
        );
      }
      setMessage('Ekspor data selesai diunduh.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestLogout = async () => {
    const unsynced = await db.outbox.count();
    if (unsynced > 0 && !logoutWarning) {
      setLogoutWarning(true);
      return;
    }
    await logoutAccount();
    navigate('/masuk');
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    try {
      await api.deleteMe();
      await switchToPreviewMode();
      navigate('/masuk');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menghapus akun.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
          Pengaturan
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
          Akun, tampilan, sinkronisasi offline, dan privasi data
        </p>
      </div>

      {message && (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-xs"
          style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
        >
          {message}
        </div>
      )}

      {/* Account Section */}
      <section className="kala-card p-5 space-y-4">
        <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          Akun &amp; Profil
        </h2>

        {sync.mode === 'preview' ? (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed" style={{ color: 'var(--secondary)' }}>
              Anda sedang memakai <strong>Mode Pratinjau</strong> dengan data contoh lokal. Masuk atau daftar untuk
              menyinkronkan catatan ke Neon Postgres di semua perangkat. Data contoh tidak akan ikut tersimpan ke
              akun baru.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/masuk"
                className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                Masuk atau daftar akun
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await switchToPreviewMode();
                  setMessage('Data contoh pratinjau diatur ulang.');
                }}
                className="kala-interactive h-10 px-3.5 rounded-xl border text-xs inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Reset data contoh</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs" style={{ color: 'var(--secondary)' }}>
                  Nama panggilan
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="kala-input w-full h-11 px-3.5 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs" style={{ color: 'var(--secondary)' }}>
                  Zona waktu
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="kala-input w-full h-11 px-3 text-sm"
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
                {sync.user?.email}
              </span>
              <button
                type="submit"
                disabled={busy}
                className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                Simpan profil
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Opt-in Special Health & Wellness Modules */}
      <section className="kala-card p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Modul Khusus &amp; Profil Kesehatan
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
            Modul ini tersembunyi secara bawaan agar beranda tetap rapi dan nyaman untuk semua pengguna. Aktifkan
            hanya fitur yang kamu butuhkan.
          </p>
        </div>

        {/* Profile Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
            Preferensi profil
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'unspecified', label: 'Standar' },
                { id: 'female', label: 'Perempuan' },
                { id: 'male', label: 'Laki-laki' },
              ] as const
            ).map((opt) => {
              const active = featurePrefs.gender === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void handleUpdateFeaturePrefs(
                      {
                        gender: opt.id,
                        ...(opt.id === 'female' ? { enableMenstrualCalendar: true } : {}),
                        ...(opt.id === 'male' ? { enableVitalityTracker: true } : {}),
                      },
                      opt.id === 'female'
                        ? 'Profil Perempuan dipilih & Kalender Menstruasi diaktifkan.'
                        : opt.id === 'male'
                          ? 'Profil Laki-laki dipilih & Vitalitas & Latihan diaktifkan.'
                          : 'Preferensi profil diubah ke Standar.'
                    )
                  }
                  className="kala-interactive h-10 px-3 rounded-xl border text-xs font-medium cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'var(--raised)',
                    borderColor: active ? 'var(--primary)' : 'var(--border)',
                    color: active ? 'var(--on-primary)' : 'var(--ink)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Independent Module Toggles */}
        <div className="space-y-2.5 pt-1">
          {/* Menstrual Calendar Toggle */}
          <div
            className="rounded-xl border p-3.5 flex items-center justify-between gap-3"
            style={{
              backgroundColor: featurePrefs.enableMenstrualCalendar ? 'var(--mod-siklus-bg)' : 'var(--raised)',
              borderColor: featurePrefs.enableMenstrualCalendar ? 'var(--mod-siklus-border)' : 'var(--border)',
            }}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 shrink-0">
                <AliveNavIcon id="siklus" active={featurePrefs.enableMenstrualCalendar} size={24} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-sm font-medium"
                    style={{
                      color: featurePrefs.enableMenstrualCalendar ? 'var(--mod-siklus-ink)' : 'var(--ink)',
                    }}
                  >
                    Kalender Menstruasi
                  </span>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-md font-medium"
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--mod-siklus-dot)',
                    }}
                  >
                    Khusus Perempuan
                  </span>
                </div>
                <p
                  className="text-xs leading-relaxed"
                  style={{
                    color: featurePrefs.enableMenstrualCalendar ? 'var(--mod-siklus-ink)' : 'var(--secondary)',
                    opacity: featurePrefs.enableMenstrualCalendar ? 0.9 : 1,
                  }}
                >
                  Catat tanggal haid, intensitas aliran, gejala, mood, fase harian, dan prediksi siklus otomatis.
                </p>
                {featurePrefs.enableMenstrualCalendar && (
                  <Link
                    to="/siklus"
                    className="inline-flex items-center gap-1 text-xs font-medium pt-1 underline"
                    style={{ color: 'var(--mod-siklus-ink)' }}
                  >
                    <span>Buka Kalender Menstruasi</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={featurePrefs.enableMenstrualCalendar}
              aria-label="Aktifkan Kalender Menstruasi"
              disabled={busy}
              onClick={() =>
                void handleUpdateFeaturePrefs(
                  { enableMenstrualCalendar: !featurePrefs.enableMenstrualCalendar },
                  !featurePrefs.enableMenstrualCalendar
                    ? 'Kalender Menstruasi diaktifkan di navigasi & beranda.'
                    : 'Kalender Menstruasi disembunyikan dari navigasi & beranda.'
                )
              }
              className="relative w-12 h-7 rounded-full shrink-0 cursor-pointer transition-colors duration-200 disabled:opacity-50"
              style={{
                backgroundColor: featurePrefs.enableMenstrualCalendar
                  ? 'var(--mod-siklus-dot)'
                  : 'var(--border-strong)',
              }}
            >
              <span
                className="block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200"
                style={{
                  transform: featurePrefs.enableMenstrualCalendar ? 'translateX(24px)' : 'translateX(4px)',
                }}
              />
            </button>
          </div>

          {/* Vitality & Strength Tracker Toggle */}
          <div
            className="rounded-xl border p-3.5 flex items-center justify-between gap-3"
            style={{
              backgroundColor: featurePrefs.enableVitalityTracker ? 'var(--mod-vitalitas-bg)' : 'var(--raised)',
              borderColor: featurePrefs.enableVitalityTracker ? 'var(--mod-vitalitas-border)' : 'var(--border)',
            }}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 shrink-0">
                <AliveNavIcon id="vitalitas" active={featurePrefs.enableVitalityTracker} size={24} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-sm font-medium"
                    style={{
                      color: featurePrefs.enableVitalityTracker ? 'var(--mod-vitalitas-ink)' : 'var(--ink)',
                    }}
                  >
                    Vitalitas &amp; Latihan
                  </span>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-md font-medium"
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--mod-vitalitas-dot)',
                    }}
                  >
                    Khusus Laki-laki
                  </span>
                </div>
                <p
                  className="text-xs leading-relaxed"
                  style={{
                    color: featurePrefs.enableVitalityTracker ? 'var(--mod-vitalitas-ink)' : 'var(--secondary)',
                    opacity: featurePrefs.enableVitalityTracker ? 0.9 : 1,
                  }}
                >
                  Pantau skor energi harian, durasi tidur, hidrasi 2L, fokus latihan kekuatan, PR, dan pemulihan otot.
                </p>
                {featurePrefs.enableVitalityTracker && (
                  <Link
                    to="/vitalitas"
                    className="inline-flex items-center gap-1 text-xs font-medium pt-1 underline"
                    style={{ color: 'var(--mod-vitalitas-ink)' }}
                  >
                    <span>Buka Vitalitas &amp; Latihan</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={featurePrefs.enableVitalityTracker}
              aria-label="Aktifkan Vitalitas dan Latihan"
              disabled={busy}
              onClick={() =>
                void handleUpdateFeaturePrefs(
                  { enableVitalityTracker: !featurePrefs.enableVitalityTracker },
                  !featurePrefs.enableVitalityTracker
                    ? 'Vitalitas & Latihan diaktifkan di navigasi & beranda.'
                    : 'Vitalitas & Latihan disembunyikan dari navigasi & beranda.'
                )
              }
              className="relative w-12 h-7 rounded-full shrink-0 cursor-pointer transition-colors duration-200 disabled:opacity-50"
              style={{
                backgroundColor: featurePrefs.enableVitalityTracker
                  ? 'var(--mod-vitalitas-dot)'
                  : 'var(--border-strong)',
              }}
            >
              <span
                className="block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200"
                style={{
                  transform: featurePrefs.enableVitalityTracker ? 'translateX(24px)' : 'translateX(4px)',
                }}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Theme Appearance */}
      <section className="kala-card p-5 space-y-3">
        <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          Tampilan
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'light', label: 'Terang (Kertas)' },
              { id: 'dark', label: 'Gelap (Arang)' },
              { id: 'system', label: 'Ikuti sistem' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTheme(opt.id)}
              className="kala-interactive h-11 px-3 rounded-xl border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: themePreference === opt.id ? 'var(--primary)' : 'var(--raised)',
                borderColor: themePreference === opt.id ? 'var(--primary)' : 'var(--border)',
                color: themePreference === opt.id ? 'var(--on-primary)' : 'var(--ink)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Sync & Data Privacy */}
      <section className="kala-card p-5 space-y-4">
        <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          Sinkronisasi &amp; Data
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <p style={{ color: 'var(--ink)' }}>
              Antrean belum tersinkron:{' '}
              <span className="font-mono-num font-medium">{sync.pendingCount} mutasi</span>
            </p>
            <p style={{ color: 'var(--muted)' }}>
              Terakhir sinkron:{' '}
              {sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleString('id-ID') : 'Belum pernah'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sync.mode === 'account' && (
              <button
                type="button"
                onClick={() => void syncNow()}
                className="kala-interactive h-10 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Sinkron sekarang</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleExportAll()}
              disabled={busy}
              className="kala-interactive h-10 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Unduh semua data (JSON)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Logout & Delete Account */}
      {sync.mode === 'account' && (
        <section className="kala-card p-5 space-y-4">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Sesi &amp; Keamanan
          </h2>

          {logoutWarning && (
            <div
              role="alert"
              className="rounded-xl p-3.5 flex items-start gap-2.5 text-xs"
              style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
              <div>
                Masih ada <strong className="font-mono-num">{sync.pendingCount}</strong> perubahan belum
                tersinkron di perangkat ini. Jika keluar sekarang, perubahan tersebut akan terhapus. Ketuk Keluar
                sekali lagi untuk melanjutkan.
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRequestLogout()}
              className="kala-interactive h-10 px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
              <span>{logoutWarning ? 'Tetap keluar & hapus data lokal' : 'Keluar akun'}</span>
            </button>

            {!deleteConfirm ? (
              <button
                type="button"
                onClick={() => setDeleteConfirm(true)}
                className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Hapus akun</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDeleteAccount()}
                className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--danger)', color: '#ffffff' }}
              >
                Konfirmasi hapus akun permanen
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
