import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { analyzeMenstrualCycles, type MenstrualPhase } from '@shared/calculations';
import type { MenstrualFlow } from '@shared/schemas';
import { db } from '@/lib/db';
import {
  formatLongDateId,
  formatMonthYearId,
  formatShortDateId,
  getMonthCalendarGrid,
  ISO_WEEKDAYS_ID,
  shiftMonth,
  todayDateKey,
} from '@/lib/dates';
import { saveFeaturePreferences, useFeaturePreferences } from '@/lib/preferences';
import { softDeleteLocalEntity, upsertLocalEntity, type SyncStateSnapshot } from '@/lib/sync-engine';
import { AliveCardBuddy } from '@/components/AliveIcons';
import { SplitWordTitle } from '@/components/SplitWordTitle';

const FLOW_OPTIONS: { id: MenstrualFlow; label: string; dots: number }[] = [
  { id: 'spotting', label: 'Bercak', dots: 1 },
  { id: 'light', label: 'Ringan', dots: 2 },
  { id: 'medium', label: 'Sedang', dots: 3 },
  { id: 'heavy', label: 'Deras', dots: 4 },
];

const SYMPTOM_OPTIONS = [
  'Kram',
  'Lelah',
  'Sakit kepala',
  'Kembung',
  'Nyeri punggung',
  'Nyeri payudara',
  'Mood sensitif',
  'Sulit tidur',
];

const MOOD_OPTIONS = [
  { id: 'tenang', label: 'Tenang' },
  { id: 'nyaman', label: 'Nyaman' },
  { id: 'berenergi', label: 'Berenergi' },
  { id: 'lelah', label: 'Lelah' },
  { id: 'sensitif', label: 'Sensitif' },
];

const PHASE_COPY: Record<MenstrualPhase, { title: string; hint: string }> = {
  menstruasi: {
    title: 'Fase Menstruasi',
    hint: 'Utamakan istirahat cukup, minum hangat, dan gerak ringan yang nyaman.',
  },
  folikular: {
    title: 'Fase Folikular',
    hint: 'Energi umumnya mulai meningkat — cocok untuk rencana baru dan olahraga rutin.',
  },
  'masa-subur': {
    title: 'Perkiraan Masa Subur',
    hint: 'Puncak energi dan jendela ovulasi perkiraan berdasarkan riwayat siklusmu.',
  },
  luteal: {
    title: 'Fase Luteal',
    hint: 'Tubuh bersiap menuju siklus berikutnya; jaga tidur dan asupan air.',
  },
  'belum-ada-data': {
    title: 'Mulai Mencatat',
    hint: 'Tandai hari pertama haid di kalender agar .kala bisa memprediksi siklusmu.',
  },
};

interface SiklusPageProps {
  sync: SyncStateSnapshot;
}

export default function SiklusPage({ sync }: SiklusPageProps) {
  const prefs = useFeaturePreferences(sync);
  const today = todayDateKey(sync.user?.timezone);
  const [selectedDate, setSelectedDate] = useState(today);
  const [calMonth, setCalMonth] = useState(today.slice(0, 7));
  const [showFertile, setShowFertile] = useState(true);

  const logs = useLiveQuery(() => db.menstrualLogs.toArray(), [], []);
  const activeLogs = useMemo(() => logs.filter((l) => !l.deletedAt), [logs]);
  const logByDate = useMemo(() => new Map(activeLogs.map((l) => [l.date, l])), [activeLogs]);

  const summary = useMemo(() => analyzeMenstrualCycles(activeLogs, today), [activeLogs, today]);
  const predictedSet = useMemo(() => new Set(summary.predictedPeriodDates), [summary.predictedPeriodDates]);
  const fertileSet = useMemo(() => new Set(summary.fertileDates), [summary.fertileDates]);
  const calCells = useMemo(() => getMonthCalendarGrid(calMonth), [calMonth]);

  const selectedLog = logByDate.get(selectedDate) ?? null;
  const [flow, setFlow] = useState<MenstrualFlow>('medium');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [mood, setMood] = useState('tenang');
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (selectedLog) {
      setFlow(selectedLog.flow);
      setSymptoms(selectedLog.symptoms || []);
      setMood(selectedLog.mood || 'tenang');
      setNote(selectedLog.note || '');
    } else {
      setFlow('medium');
      setSymptoms([]);
      setMood('tenang');
      setNote('');
    }
    setSavedNotice(null);
  }, [selectedDate, selectedLog?.id, selectedLog?.updatedAt]);

  if (!prefs.enableMenstrualCalendar) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div
          className="kala-card p-6 sm:p-7 space-y-4 text-center"
          style={{ borderColor: 'var(--mod-siklus-border)' }}
        >
          <div className="flex justify-center">
            <AliveCardBuddy kind="cycle" size={62} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              Kalender Menstruasi belum diaktifkan
            </h1>
            <p className="text-xs leading-relaxed max-w-md mx-auto" style={{ color: 'var(--secondary)' }}>
              Modul ini bersifat opsional dan tersembunyi secara bawaan demi kenyamanan semua pengguna. Aktifkan
              untuk mencatat siklus, intensitas aliran, gejala, mood, dan perkiraan tanggal haid berikutnya secara
              privat.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                void saveFeaturePreferences(sync, {
                  enableMenstrualCalendar: true,
                })
              }
              className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--mod-siklus-dot)', color: '#ffffff' }}
            >
              Aktifkan Kalender Menstruasi
            </button>
            <Link
              to="/pengaturan"
              className="kala-interactive h-10 px-4 rounded-xl border text-xs font-medium inline-flex items-center"
              style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            >
              Buka Pengaturan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) => (prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]));
  };

  const handleSaveLog = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const id = selectedLog?.id ?? crypto.randomUUID();
    await upsertLocalEntity('menstrualLog', {
      id,
      date: selectedDate,
      flow,
      symptoms,
      mood,
      note: note.trim(),
    });
    setSavedNotice(`Catatan siklus ${formatShortDateId(selectedDate)} tersimpan.`);
  };

  const handleQuickMarkToday = async () => {
    setSelectedDate(today);
    setCalMonth(today.slice(0, 7));
    const existing = logByDate.get(today);
    await upsertLocalEntity('menstrualLog', {
      id: existing?.id ?? crypto.randomUUID(),
      date: today,
      flow: existing?.flow ?? 'medium',
      symptoms: existing?.symptoms ?? [],
      mood: existing?.mood ?? 'tenang',
      note: existing?.note ?? '',
    });
    setSavedNotice('Hari ini ditandai sebagai hari menstruasi.');
  };

  const handleDeleteLog = async () => {
    if (!selectedLog) return;
    await softDeleteLocalEntity('menstrualLog', selectedLog.id);
    setSavedNotice(`Tanda haid pada ${formatShortDateId(selectedDate)} dihapus.`);
  };

  const phaseInfo = PHASE_COPY[summary.currentPhase];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--mod-siklus-dot)' }}>
            Modul Khusus Privat · Offline-First
          </p>
          <SplitWordTitle
            text="Kalender Menstruasi"
            as="h1"
            className="text-2xl sm:text-[28px] font-medium tracking-tight mt-0.5"
          />
          <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
            Pantau tanggal haid, intensitas, gejala, mood, dan perkiraan siklus berikutnya
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleQuickMarkToday()}
            className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--mod-siklus-dot)', color: '#ffffff' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>{logByDate.has(today) ? 'Perbarui hari ini' : 'Tandai haid hari ini'}</span>
          </button>
        </div>
      </div>

      {/* Top 3 Living Pastel Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="rounded-2xl p-5 border flex flex-col justify-between min-h-[136px]"
          style={{
            backgroundColor: 'var(--mod-siklus-bg)',
            borderColor: 'var(--mod-siklus-border)',
            color: 'var(--mod-siklus-ink)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-siklus-dot)' }} />
              Fase Saat Ini
            </span>
            {summary.currentCycleDay && (
              <span className="text-xs font-mono-num opacity-85">Hari ke-{summary.currentCycleDay}</span>
            )}
          </div>
          <div className="flex items-end justify-between gap-3 mt-3">
            <div className="min-w-0">
              <div className="text-xl font-medium tracking-tight">{phaseInfo.title}</div>
              <p className="text-xs mt-1 opacity-85 leading-snug">{phaseInfo.hint}</p>
            </div>
            <AliveCardBuddy kind="cycle" size={48} />
          </div>
        </motion.div>

        <div className="kala-card p-5 flex flex-col justify-between min-h-[136px]">
          <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Prediksi Haid Berikutnya
          </span>
          <div className="mt-2">
            {summary.nextPeriodStart ? (
              <>
                <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                  {summary.daysUntilNextPeriod !== null && summary.daysUntilNextPeriod > 0
                    ? `${summary.daysUntilNextPeriod} hari lagi`
                    : summary.daysUntilNextPeriod === 0
                      ? 'Diperkirakan hari ini'
                      : `Lewat ${Math.abs(summary.daysUntilNextPeriod ?? 0)} hari`}
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--secondary)' }}>
                  Sekitar {formatShortDateId(summary.nextPeriodStart)} –{' '}
                  {formatShortDateId(summary.nextPeriodEnd || summary.nextPeriodStart)}
                </p>
              </>
            ) : (
              <>
                <div className="text-lg font-medium" style={{ color: 'var(--ink)' }}>
                  Belum ada prediksi
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                  Catat minimal 1 hari haid untuk menghitung perkiraan otomatis.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="kala-card p-5 flex flex-col justify-between min-h-[136px]">
          <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
            Pola Siklusmu
          </span>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {summary.averageCycleLength} <span className="text-xs font-normal">hari</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Rata-rata siklus
              </p>
            </div>
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {summary.averagePeriodLength} <span className="text-xs font-normal">hari</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Rata-rata durasi
              </p>
            </div>
          </div>
          <p className="text-[11px] mt-2 font-mono-num" style={{ color: 'var(--muted)' }}>
            {summary.episodes.length} periode tercatat · Privasi akun terjaga
          </p>
        </div>
      </section>

      {/* Main 2-Column Interactive Calendar + Selected Day Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendar Column */}
        <section className="lg:col-span-7 kala-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {formatMonthYearId(calMonth)}
              </h2>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                Ketuk tanggal mana pun untuk mencatat atau mengedit
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalMonth((m) => shiftMonth(m, -1))}
                aria-label="Bulan sebelumnya"
                className="kala-interactive w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(today);
                  setCalMonth(today.slice(0, 7));
                }}
                className="kala-interactive h-9 px-3 rounded-xl border text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                Hari ini
              </button>
              <button
                type="button"
                onClick={() => setCalMonth((m) => shiftMonth(m, 1))}
                aria-label="Bulan berikutnya"
                className="kala-interactive w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {ISO_WEEKDAYS_ID.map((d) => (
              <div key={d.day} className="text-[11px] font-medium py-1" style={{ color: 'var(--muted)' }}>
                {d.short}
              </div>
            ))}

            {calCells.map((cell) => {
              const entry = logByDate.get(cell.dateKey);
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === today;
              const isPredicted = predictedSet.has(cell.dateKey);
              const isFertile = showFertile && fertileSet.has(cell.dateKey);
              const isOvulation = showFertile && summary.ovulationDate === cell.dateKey;

              const flowDots =
                entry?.flow === 'heavy' ? 3 : entry?.flow === 'medium' ? 2 : entry ? 1 : 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  className="kala-interactive relative h-12 sm:h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer border text-xs font-mono-num"
                  style={{
                    opacity: cell.inCurrentMonth ? 1 : 0.35,
                    backgroundColor: entry
                      ? 'var(--mod-siklus-bg)'
                      : isFertile
                        ? 'var(--mod-vitalitas-bg)'
                        : isSelected
                          ? 'var(--raised)'
                          : 'transparent',
                    borderColor: isSelected
                      ? 'var(--primary)'
                      : entry
                        ? 'var(--mod-siklus-dot)'
                        : isPredicted
                          ? 'var(--mod-siklus-dot)'
                          : isFertile
                            ? 'var(--mod-vitalitas-border)'
                            : 'var(--border)',
                    borderStyle: !entry && isPredicted ? 'dashed' : 'solid',
                    borderWidth: isSelected ? '2px' : '1px',
                    color: entry ? 'var(--mod-siklus-ink)' : 'var(--ink)',
                  }}
                >
                  <span
                    className={isToday ? 'font-bold underline decoration-2 underline-offset-2' : 'font-medium'}
                  >
                    {cell.dayNumber}
                  </span>
                  <span className="flex items-center gap-0.5 h-2">
                    {flowDots > 0 &&
                      Array.from({ length: flowDots }).map((_, i) => (
                        <span
                          key={i}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--mod-siklus-dot)' }}
                        />
                      ))}
                    {!entry && isPredicted && (
                      <span
                        className="w-1.5 h-1.5 rounded-full opacity-60"
                        style={{ backgroundColor: 'var(--mod-siklus-dot)' }}
                      />
                    )}
                    {!entry && !isPredicted && isOvulation && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: 'var(--mod-vitalitas-dot)' }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend & Fertile Toggle */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-[11px]"
            style={{ borderColor: 'var(--border)', color: 'var(--secondary)' }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded border"
                  style={{ backgroundColor: 'var(--mod-siklus-bg)', borderColor: 'var(--mod-siklus-dot)' }}
                />
                Hari haid tercatat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded border border-dashed"
                  style={{ borderColor: 'var(--mod-siklus-dot)' }}
                />
                Prediksi haid
              </span>
              {showFertile && (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded border"
                    style={{ backgroundColor: 'var(--mod-vitalitas-bg)', borderColor: 'var(--mod-vitalitas-dot)' }}
                  />
                  Perkiraan masa subur
                </span>
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showFertile}
                onChange={(e) => setShowFertile(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              <span>Tampilkan masa subur</span>
            </label>
          </div>
        </section>

        {/* Right Column: Selected Date Form */}
        <section className="lg:col-span-5 kala-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium" style={{ color: 'var(--mod-siklus-dot)' }}>
                {selectedLog ? 'Tercatat sebagai hari haid' : 'Catat hari haid'}
              </p>
              <h2 className="text-base font-medium mt-0.5" style={{ color: 'var(--ink)' }}>
                {formatLongDateId(selectedDate)}
              </h2>
            </div>
            {selectedLog && (
              <button
                type="button"
                onClick={() => void handleDeleteLog()}
                aria-label="Hapus tanda haid"
                className="kala-interactive h-9 px-2.5 rounded-xl text-xs inline-flex items-center gap-1 cursor-pointer"
                style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          <form onSubmit={(e) => void handleSaveLog(e)} className="space-y-4">
            {/* Flow Intensity */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Intensitas aliran
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {FLOW_OPTIONS.map((opt) => {
                  const active = flow === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFlow(opt.id)}
                      className="kala-interactive py-2 px-2 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--mod-siklus-bg)' : 'var(--raised)',
                        borderColor: active ? 'var(--mod-siklus-dot)' : 'var(--border)',
                        color: active ? 'var(--mod-siklus-ink)' : 'var(--ink)',
                      }}
                    >
                      <span>{opt.label}</span>
                      <span className="flex gap-0.5">
                        {Array.from({ length: opt.dots }).map((_, idx) => (
                          <span
                            key={idx}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--mod-siklus-dot)' }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mood */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Suasana hati
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MOOD_OPTIONS.map((m) => {
                  const active = mood === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMood(m.id)}
                      className="kala-interactive h-8 px-3 rounded-lg border text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--primary)' : 'var(--raised)',
                        borderColor: active ? 'var(--primary)' : 'var(--border)',
                        color: active ? 'var(--on-primary)' : 'var(--ink)',
                      }}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Symptoms */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Gejala yang dirasakan (opsional)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SYMPTOM_OPTIONS.map((sym) => {
                  const active = symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      className="kala-interactive h-8 px-2.5 rounded-lg border text-xs cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--mod-siklus-bg)' : 'var(--surface)',
                        borderColor: active ? 'var(--mod-siklus-dot)' : 'var(--border)',
                        color: active ? 'var(--mod-siklus-ink)' : 'var(--secondary)',
                      }}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note */}
            <div className="space-y-1.5">
              <label htmlFor="siklus-note" className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Catatan pribadi
              </label>
              <textarea
                id="siklus-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misal: minum teh jahe, butuh kompres hangat..."
                className="kala-input w-full px-3 py-2 text-xs resize-none"
              />
            </div>

            {savedNotice && (
              <p
                role="status"
                className="text-xs px-3 py-2 rounded-xl"
                style={{ backgroundColor: 'var(--positive-bg)', color: 'var(--positive)' }}
              >
                {savedNotice}
              </p>
            )}

            <button
              type="submit"
              className="kala-interactive w-full h-11 rounded-xl text-sm font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--mod-siklus-dot)', color: '#ffffff' }}
            >
              {selectedLog ? 'Simpan perubahan' : 'Simpan catatan haid'}
            </button>
          </form>
        </section>
      </div>

      {/* Cycle History & Privacy Footnote */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 kala-card p-5 space-y-3">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Riwayat Siklus Terbaru
          </h2>
          {summary.episodes.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Belum ada periode tercatat. Ketuk tanggal di kalender untuk mulai mencatat siklus pertamamu.
            </p>
          ) : (
            <div className="space-y-2">
              {summary.episodes.slice(0, 6).map((ep) => (
                <div
                  key={ep.startDate}
                  className="px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
                >
                  <div>
                    <span className="font-medium" style={{ color: 'var(--ink)' }}>
                      {formatShortDateId(ep.startDate)} – {formatShortDateId(ep.endDate)}
                    </span>
                    <span className="ml-2 font-mono-num" style={{ color: 'var(--mod-siklus-dot)' }}>
                      {ep.durationDays} hari
                    </span>
                  </div>
                  <span className="font-mono-num" style={{ color: 'var(--muted)' }}>
                    {ep.cycleLengthFromPrev ? `Jarak siklus ${ep.cycleLengthFromPrev} hari` : 'Periode awal'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 kala-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--ink)' }}>
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--mod-siklus-dot)' }} />
            <span>Privasi &amp; Catatan Kesehatan</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--secondary)' }}>
            Data siklusmu hanya tersimpan di perangkat ini dan akun pribadimu (terisolasi per akun) serta tidak
            ditampilkan di Linimasa utama Beranda. Kamu dapat menyembunyikan modul ini kapan saja dari menu{' '}
            <Link to="/pengaturan" className="underline" style={{ color: 'var(--primary)' }}>
              Pengaturan
            </Link>
            .
          </p>
          <p className="text-[11px] flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Prediksi bersifat perkiraan pribadi dan bukan pengganti konsultasi tenaga medis.</span>
          </p>
        </section>
      </div>
    </div>
  );
}
