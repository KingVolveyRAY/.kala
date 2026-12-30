import { RefreshCw, Check, CloudOff, HardDrive, AlertCircle } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import type { SyncStateSnapshot } from '@/lib/sync-engine';
import { syncNow } from '@/lib/sync-engine';

export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed top-4 right-4 z-50 max-w-sm rounded-2xl border p-3.5 flex items-center gap-3"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border-strong)',
        boxShadow: 'var(--shadow-float)',
      }}
    >
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium" style={{ color: 'var(--ink)' }}>
          Pembaruan .kala siap dipasang
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
          Muat ulang agar fitur terbaru aktif.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          className="kala-interactive h-9 px-2.5 rounded-lg text-xs cursor-pointer"
          style={{ color: 'var(--secondary)', backgroundColor: 'var(--raised)' }}
        >
          Nanti
        </button>
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="kala-interactive h-9 px-3 rounded-lg text-xs font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          Muat versi baru
        </button>
      </div>
    </div>
  );
}

export function SyncStatusBadge({ sync }: { sync: SyncStateSnapshot }) {
  if (sync.mode === 'preview') {
    return (
      <span
        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs border"
        style={{
          backgroundColor: 'var(--raised)',
          borderColor: 'var(--border)',
          color: 'var(--secondary)',
        }}
        title="Data pratinjau hanya tersimpan di perangkat ini"
      >
        <HardDrive className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
        <span className="hidden sm:inline">Tersimpan di perangkat</span>
      </span>
    );
  }

  const label =
    sync.status === 'syncing'
      ? 'Menyinkronkan'
      : sync.status === 'synced'
        ? 'Tersinkron'
        : sync.status === 'offline'
          ? `Offline${sync.pendingCount > 0 ? ` (${sync.pendingCount})` : ''}`
          : sync.status === 'error'
            ? 'Gagal sinkron'
            : `Tersimpan di perangkat${sync.pendingCount > 0 ? ` (${sync.pendingCount})` : ''}`;

  const icon =
    sync.status === 'syncing' ? (
      <RefreshCw className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
    ) : sync.status === 'synced' ? (
      <Check className="w-3.5 h-3.5" style={{ color: 'var(--positive)' }} strokeWidth={1.7} aria-hidden="true" />
    ) : sync.status === 'offline' ? (
      <CloudOff className="w-3.5 h-3.5" style={{ color: 'var(--warning)' }} strokeWidth={1.5} aria-hidden="true" />
    ) : sync.status === 'error' ? (
      <AlertCircle className="w-3.5 h-3.5" style={{ color: 'var(--danger)' }} strokeWidth={1.5} aria-hidden="true" />
    ) : (
      <HardDrive className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
    );

  return (
    <button
      type="button"
      onClick={() => void syncNow()}
      disabled={sync.status === 'syncing' || sync.status === 'offline'}
      className="kala-interactive inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs border cursor-pointer disabled:cursor-default"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--secondary)',
      }}
      title={sync.lastError || 'Ketuk untuk menyinkronkan data'}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
