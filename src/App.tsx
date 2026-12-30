import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { AppShell } from '@/components/AppShell';
import { CommandPalette } from '@/components/CommandPalette';
import { SmoothScrollProvider } from '@/components/SmoothScrollProvider';
import {
  QuickRecordModal,
  UndoToast,
  type QuickRecordType,
  type UndoToastItem,
} from '@/components/QuickRecordModal';
import {
  attachNetworkSyncListeners,
  bootstrapLocalSession,
  getSyncState,
  subscribeSyncState,
  type SyncStateSnapshot,
} from '@/lib/sync-engine';
import { useFeaturePreferences } from '@/lib/preferences';
import { useTheme } from '@/lib/theme';

const BerandaPage = lazy(() => import('@/pages/BerandaPage'));
const KeuanganPage = lazy(() => import('@/pages/KeuanganPage'));
const KesehatanPage = lazy(() => import('@/pages/KesehatanPage'));
const KalenderPage = lazy(() => import('@/pages/KalenderPage'));
const AgendaPage = lazy(() => import('@/pages/AgendaPage'));
const CatatanPage = lazy(() => import('@/pages/CatatanPage'));
const KebiasaanPage = lazy(() => import('@/pages/KebiasaanPage'));
const BukuPage = lazy(() => import('@/pages/BukuPage'));
const InfoPentingPage = lazy(() => import('@/pages/InfoPentingPage'));
const SiklusPage = lazy(() => import('@/pages/SiklusPage'));
const VitalitasPage = lazy(() => import('@/pages/VitalitasPage'));
const PengaturanPage = lazy(() => import('@/pages/PengaturanPage'));
const MasukPage = lazy(() => import('@/pages/MasukPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function PageSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Memuat halaman">
      <div className="h-8 w-52 rounded-xl" style={{ backgroundColor: 'var(--raised)' }} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-32 rounded-2xl" style={{ backgroundColor: 'var(--raised)' }} />
        <div className="h-32 rounded-2xl" style={{ backgroundColor: 'var(--raised)' }} />
        <div className="h-32 rounded-2xl" style={{ backgroundColor: 'var(--raised)' }} />
      </div>
      <div className="h-64 rounded-2xl" style={{ backgroundColor: 'var(--raised)' }} />
    </div>
  );
}

function AppWorkspace() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<SyncStateSnapshot>(() => getSyncState());
  const featurePrefs = useFeaturePreferences(sync);
  const { preference, isDark, setPreference, toggleLightDark } = useTheme();

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickType, setQuickType] = useState<QuickRecordType | null>(null);
  const [quickDate, setQuickDate] = useState<string | undefined>(undefined);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToastItem | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  useEffect(() => {
    const unsub = subscribeSyncState(setSync);
    const detachNet = attachNetworkSyncListeners();
    bootstrapLocalSession().finally(() => setReady(true));
    return () => {
      unsub();
      detachNet();
    };
  }, []);

  useEffect(() => {
    const shortcut = searchParams.get('catat') as QuickRecordType | null;
    if (shortcut && ['expense', 'income', 'workout', 'event', 'note', 'reading', 'habit'].includes(shortcut)) {
      setQuickType(shortcut);
      setQuickDate(undefined);
      setQuickOpen(true);
      searchParams.delete('catat');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleOpenQuickRecord = useCallback((type?: QuickRecordType, date?: string) => {
    setQuickType(type || null);
    setQuickDate(date);
    setQuickOpen(true);
  }, []);

  return (
    <SmoothScrollProvider>
      <AppShell
        sync={sync}
        featurePrefs={featurePrefs}
        isDark={isDark}
        onToggleTheme={toggleLightDark}
        onOpenQuickRecord={handleOpenQuickRecord}
        onOpenCommandPalette={() => setCmdOpen(true)}
      >
        {!ready ? (
          <PageSkeleton />
        ) : (
          <Suspense fallback={<PageSkeleton />}>
            <Routes>
              <Route
                path="/"
                element={
                  <BerandaPage
                    sync={sync}
                    featurePrefs={featurePrefs}
                    isDark={isDark}
                    celebrateKey={celebrateKey}
                    onOpenQuickRecord={handleOpenQuickRecord}
                  />
                }
              />
              <Route path="/keuangan" element={<KeuanganPage />} />
              <Route path="/kesehatan" element={<KesehatanPage />} />
              <Route
                path="/kalender"
                element={<KalenderPage onOpenQuickRecord={handleOpenQuickRecord} />}
              />
              <Route path="/agenda" element={<AgendaPage />} />
              <Route path="/catatan" element={<CatatanPage />} />
              <Route path="/kebiasaan" element={<KebiasaanPage />} />
              <Route path="/buku" element={<BukuPage />} />
              <Route path="/info" element={<InfoPentingPage />} />
              <Route path="/siklus" element={<SiklusPage sync={sync} />} />
              <Route path="/vitalitas" element={<VitalitasPage sync={sync} />} />
              <Route
                path="/pengaturan"
                element={
                  <PengaturanPage
                    sync={sync}
                    themePreference={preference}
                    onChangeTheme={setPreference}
                  />
                }
              />
              <Route path="/masuk" element={<MasukPage isDark={isDark} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}

        <QuickRecordModal
          open={quickOpen}
          initialType={quickType}
          defaultDate={quickDate}
          onClose={() => setQuickOpen(false)}
          onSaved={(toast) => {
            setUndoToast(toast);
            setCelebrateKey((k) => k + 1);
          }}
        />

        <UndoToast toast={undoToast} onDismiss={() => setUndoToast(null)} />

        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onOpenQuickRecord={(tp) => handleOpenQuickRecord(tp)}
          isDark={isDark}
          onToggleTheme={toggleLightDark}
          featurePrefs={featurePrefs}
        />
      </AppShell>
    </SmoothScrollProvider>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppWorkspace />
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
}
