import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GenderPreference } from '@shared/schemas';
import { KalMascot } from '@/components/KalMascot';
import { AliveNavIcon } from '@/components/AliveIcons';
import { api } from '@/lib/api';
import { saveFeaturePreferences } from '@/lib/preferences';
import { enterAccountMode, getSyncState, switchToPreviewMode } from '@/lib/sync-engine';

const KalMascot3D = lazy(() =>
  import('@/components/KalMascot3D').then((m) => ({ default: m.KalMascot3D }))
);

const GENDER_OPTIONS: {
  id: GenderPreference;
  label: string;
  shortHint: string;
}[] = [
  { id: 'unspecified', label: 'Standar', shortHint: 'Semua modul dasar' },
  { id: 'female', label: 'Perempuan', shortHint: '+ Kalender Menstruasi' },
  { id: 'male', label: 'Laki-laki', shortHint: '+ Vitalitas & Latihan' },
];

export default function MasukPage({ isDark = false }: { isDark?: boolean }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<GenderPreference>('unspecified');
  const [enableSpecial, setEnableSpecial] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enableMenstrualCalendar = gender === 'female' && enableSpecial;
  const enableVitalityTracker = gender === 'male' && enableSpecial;

  const handleSelectGender = (next: GenderPreference) => {
    setGender(next);
    if (next !== 'unspecified') {
      setEnableSpecial(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const res =
        tab === 'register'
          ? await api.register({
              name: name.trim(),
              email: email.trim(),
              password,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta',
              gender,
              enableMenstrualCalendar,
              enableVitalityTracker,
            })
          : await api.login({ email: email.trim(), password });

      await enterAccountMode(res.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke server');
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async () => {
    setBusy(true);
    await switchToPreviewMode();
    await saveFeaturePreferences(getSyncState(), {
      gender,
      enableMenstrualCalendar,
      enableVitalityTracker,
    });
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-[calc(100dvh-8rem)] flex items-center justify-center py-6">
      <div className="kala-card w-full max-w-md p-6 sm:p-7 space-y-5">
        <div className="flex flex-col items-center text-center gap-2">
          <div
            className="w-28 h-28 rounded-3xl border flex items-center justify-center"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <Suspense fallback={<KalMascot size={64} />}>
              <KalMascot3D size={110} isDark={isDark} />
            </Suspense>
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              .kala
            </h1>
            <p className="text-xs mt-0.5 max-w-xs" style={{ color: 'var(--muted)' }}>
              Uang, gerak, kebiasaan, bacaan, dan catatan dalam satu linimasa.
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-2 p-1 rounded-xl border"
          style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className="kala-interactive h-9 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: tab === 'login' ? 'var(--surface)' : 'transparent',
              color: tab === 'login' ? 'var(--ink)' : 'var(--muted)',
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className="kala-interactive h-9 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: tab === 'register' ? 'var(--surface)' : 'transparent',
              color: tab === 'register' ? 'var(--ink)' : 'var(--muted)',
            }}
          >
            Daftar akun
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === 'register' && (
            <div className="space-y-1">
              <label htmlFor="auth-name" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Nama
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rayhan"
                className="kala-input w-full h-11 px-3.5 text-sm"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="kala-input w-full h-11 px-3.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-pass" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
              Kata sandi
            </label>
            <input
              id="auth-pass"
              type="password"
              autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
              required
              minLength={tab === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'register' ? 'Minimal 8 karakter' : 'Masukkan kata sandi'}
              className="kala-input w-full h-11 px-3.5 text-sm"
            />
          </div>

          {/* Optional Profile & Special Feature Discovery (shown on Register & usable for Preview) */}
          <div
            className="rounded-2xl border p-3.5 space-y-2.5"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium" style={{ color: 'var(--ink)' }}>
                Profil &amp; Fitur Khusus (Opsional)
              </span>
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                {tab === 'login' ? 'Untuk Daftar & Pratinjau' : 'Bisa diubah di Pengaturan'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {GENDER_OPTIONS.map((opt) => {
                const active = gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectGender(opt.id)}
                    className="kala-interactive px-2 py-2 rounded-xl border text-center cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? opt.id === 'female'
                          ? 'var(--mod-siklus-bg)'
                          : opt.id === 'male'
                            ? 'var(--mod-vitalitas-bg)'
                            : 'var(--surface)'
                        : 'var(--surface)',
                      borderColor: active
                        ? opt.id === 'female'
                          ? 'var(--mod-siklus-dot)'
                          : opt.id === 'male'
                            ? 'var(--mod-vitalitas-dot)'
                            : 'var(--primary)'
                        : 'var(--border)',
                      color: active
                        ? opt.id === 'female'
                          ? 'var(--mod-siklus-ink)'
                          : opt.id === 'male'
                            ? 'var(--mod-vitalitas-ink)'
                            : 'var(--ink)'
                        : 'var(--secondary)',
                    }}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] opacity-80 leading-tight mt-0.5">{opt.shortHint}</div>
                  </button>
                );
              })}
            </div>

            {gender === 'female' && (
              <div
                className="rounded-xl border p-3 space-y-2 text-xs"
                style={{
                  backgroundColor: 'var(--mod-siklus-bg)',
                  borderColor: 'var(--mod-siklus-border)',
                  color: 'var(--mod-siklus-ink)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <AliveNavIcon id="siklus" active size={24} />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Fitur khusus Perempuan: Kalender Menstruasi</p>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      Catat tanggal haid, intensitas aliran, gejala, mood, fase harian, dan prediksi siklus berikutnya
                      secara privat dan offline-first.
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={enableSpecial}
                    onChange={(e) => setEnableSpecial(e.target.checked)}
                    className="accent-[var(--mod-siklus-dot)]"
                  />
                  <span>Aktifkan Kalender Menstruasi sekarang</span>
                </label>
              </div>
            )}

            {gender === 'male' && (
              <div
                className="rounded-xl border p-3 space-y-2 text-xs"
                style={{
                  backgroundColor: 'var(--mod-vitalitas-bg)',
                  borderColor: 'var(--mod-vitalitas-border)',
                  color: 'var(--mod-vitalitas-ink)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <AliveNavIcon id="vitalitas" active size={24} />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Fitur khusus Laki-laki: Vitalitas &amp; Latihan</p>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      Pantau skor energi harian, durasi tidur, target hidrasi 2L, fokus latihan kekuatan, Personal
                      Record (PR), dan pemulihan otot secara privat.
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={enableSpecial}
                    onChange={(e) => setEnableSpecial(e.target.checked)}
                    className="accent-[var(--mod-vitalitas-dot)]"
                  />
                  <span>Aktifkan Vitalitas &amp; Latihan sekarang</span>
                </label>
              </div>
            )}

            {gender === 'unspecified' && (
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                Secara bawaan modul khusus tidak ditampilkan di depan. Pilih <strong>Perempuan</strong> untuk Kalender
                Menstruasi atau <strong>Laki-laki</strong> untuk Vitalitas &amp; Latihan — atau atur kapan saja lewat{' '}
                <strong>Pengaturan</strong>.
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs px-3 py-2 rounded-xl"
              style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="kala-interactive w-full h-11 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            {busy ? 'Memproses...' : tab === 'register' ? 'Daftar & mulai' : 'Masuk'}
          </button>
        </form>

        <div className="pt-3 border-t space-y-2.5 text-center" style={{ borderColor: 'var(--border)' }}>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePreview()}
            className="kala-interactive w-full h-10 rounded-xl border text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            Coba dulu dengan Mode Pratinjau
          </button>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--muted)' }}>
            Data contoh di Mode Pratinjau hanya tersimpan di perangkat ini dan tidak ikut masuk saat Anda mendaftar.
          </p>
        </div>
      </div>
    </div>
  );
}
