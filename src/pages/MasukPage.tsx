import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KalMascot } from '@/components/KalMascot';
import { api } from '@/lib/api';
import { enterAccountMode, switchToPreviewMode } from '@/lib/sync-engine';

const KalMascot3D = lazy(() =>
  import('@/components/KalMascot3D').then((m) => ({ default: m.KalMascot3D }))
);

export default function MasukPage({ isDark = false }: { isDark?: boolean }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
