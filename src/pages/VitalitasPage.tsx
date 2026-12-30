import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { Award, Droplets, Flame, Minus, Moon, Plus, ShieldCheck, Zap } from 'lucide-react';
import {
  computeDailyVitalityScore,
  getWeekRangeMonSun,
  summarizeVitalityWeek,
} from '@shared/calculations';
import { db } from '@/lib/db';
import { formatLongDateId, formatShortDateId, getWeekdayShortId, todayDateKey } from '@/lib/dates';
import { saveFeaturePreferences, useFeaturePreferences } from '@/lib/preferences';
import { upsertLocalEntity, type SyncStateSnapshot } from '@/lib/sync-engine';
import { AliveCardBuddy } from '@/components/AliveIcons';
import { SplitWordTitle } from '@/components/SplitWordTitle';

const TRAINING_FOCUS_OPTIONS = [
  'Push (Dada & Bahu)',
  'Pull (Punggung & Bisep)',
  'Legs (Kaki & Core)',
  'Full Body',
  'Kardio & Stamina',
  'Pemulihan Aktif',
  'Istirahat',
];

const ENERGY_LABELS = ['Sangat lelah', 'Rendah', 'Stabil', 'Kuat', 'Prima'];
const RECOVERY_LABELS = ['Pegal berat', 'Butuh pulih', 'Cukup', 'Siap latihan', 'Segar penuh'];

interface VitalitasPageProps {
  sync: SyncStateSnapshot;
}

export default function VitalitasPage({ sync }: VitalitasPageProps) {
  const prefs = useFeaturePreferences(sync);
  const today = todayDateKey(sync.user?.timezone);
  const [selectedDate, setSelectedDate] = useState(today);

  const logs = useLiveQuery(() => db.vitalityLogs.toArray(), [], []);
  const activeLogs = useMemo(() => logs.filter((l) => !l.deletedAt), [logs]);
  const logByDate = useMemo(() => new Map(activeLogs.map((l) => [l.date, l])), [activeLogs]);

  const weekSummary = useMemo(
    () => summarizeVitalityWeek(activeLogs, selectedDate),
    [activeLogs, selectedDate]
  );
  const weekDays = useMemo(() => getWeekRangeMonSun(selectedDate).days, [selectedDate]);

  const existing = logByDate.get(selectedDate) ?? null;
  const [energyLevel, setEnergyLevel] = useState(4);
  const [recoveryScore, setRecoveryScore] = useState(4);
  const [sleepMinutes, setSleepMinutes] = useState(450);
  const [waterGlasses, setWaterGlasses] = useState(6);
  const [trainingFocus, setTrainingFocus] = useState('Full Body');
  const [prHighlight, setPrHighlight] = useState('');
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setEnergyLevel(existing.energyLevel);
      setRecoveryScore(existing.recoveryScore);
      setSleepMinutes(existing.sleepMinutes);
      setWaterGlasses(existing.waterGlasses);
      setTrainingFocus(existing.trainingFocus || '');
      setPrHighlight(existing.prHighlight || '');
      setNote(existing.note || '');
    } else {
      setEnergyLevel(4);
      setRecoveryScore(4);
      setSleepMinutes(450);
      setWaterGlasses(6);
      setTrainingFocus('');
      setPrHighlight('');
      setNote('');
    }
    setSavedNotice(null);
  }, [selectedDate, existing?.id, existing?.updatedAt]);

  if (!prefs.enableVitalityTracker) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div
          className="kala-card p-6 sm:p-7 space-y-4 text-center"
          style={{ borderColor: 'var(--mod-vitalitas-border)' }}
        >
          <div className="flex justify-center">
            <AliveCardBuddy kind="vitality" size={62} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--ink)' }}>
              Vitalitas &amp; Latihan belum diaktifkan
            </h1>
            <p className="text-xs leading-relaxed max-w-md mx-auto" style={{ color: 'var(--secondary)' }}>
              Modul khusus ini bersifat opsional untuk memantau skor energi harian, durasi tidur, hidrasi, fokus
              latihan kekuatan, Personal Record (PR), dan pemulihan otot secara privat.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                void saveFeaturePreferences(sync, {
                  enableVitalityTracker: true,
                })
              }
              className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--mod-vitalitas-dot)', color: '#ffffff' }}
            >
              Aktifkan Vitalitas &amp; Latihan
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

  const livePreviewScore = computeDailyVitalityScore({
    energyLevel,
    sleepMinutes,
    waterGlasses,
    recoveryScore,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertLocalEntity('vitalityLog', {
      id: existing?.id ?? crypto.randomUUID(),
      date: selectedDate,
      energyLevel,
      sleepMinutes,
      waterGlasses,
      recoveryScore,
      trainingFocus,
      prHighlight: prHighlight.trim(),
      note: note.trim(),
    });
    setSavedNotice(`Check-in vitalitas ${formatShortDateId(selectedDate)} tersimpan (skor ${livePreviewScore}/100).`);
  };

  const sleepHoursFormatted = (sleepMinutes / 60).toFixed(1).replace('.', ',');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--mod-vitalitas-dot)' }}>
            Modul Khusus Performa &amp; Pemulihan · Offline-First
          </p>
          <SplitWordTitle
            text="Vitalitas & Latihan"
            as="h1"
            className="text-2xl sm:text-[28px] font-medium tracking-tight mt-0.5"
          />
          <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
            Pantau energi harian, tidur, hidrasi 2L, fokus latihan kekuatan, PR, dan pemulihan otot
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Pilih tanggal check-in"
            className="kala-input h-10 px-3 text-xs font-mono-num"
          />
        </div>
      </div>

      {/* Top 3 Living Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="rounded-2xl p-5 border flex flex-col justify-between min-h-[136px]"
          style={{
            backgroundColor: 'var(--mod-vitalitas-bg)',
            borderColor: 'var(--mod-vitalitas-border)',
            color: 'var(--mod-vitalitas-ink)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-medium">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-vitalitas-dot)' }} />
              Skor Vitalitas Pekan Ini
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono-num">
              <Flame className="w-3.5 h-3.5" />
              {weekSummary.streakDays} hari
            </span>
          </div>
          <div className="flex items-end justify-between gap-3 mt-3">
            <div>
              <div className="text-3xl font-medium font-mono-num tracking-tight">
                {weekSummary.vitalityScore}
                <span className="text-sm font-normal opacity-75">/100</span>
              </div>
              <p className="text-xs mt-1 opacity-85">
                {weekSummary.loggedDays > 0
                  ? `${weekSummary.loggedDays} hari tercatat pekan ini`
                  : 'Isi check-in pertama untuk melihat skor'}
              </p>
            </div>
            <AliveCardBuddy kind="vitality" size={50} />
          </div>
        </motion.div>

        <div className="kala-card p-5 flex flex-col justify-between min-h-[136px]">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            <Moon className="w-3.5 h-3.5" />
            Tidur &amp; Pemulihan Otot
          </span>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {weekSummary.avgSleepHours.toFixed(1).replace('.', ',')} <span className="text-xs font-normal">jam</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Rata-rata tidur
              </p>
            </div>
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {weekSummary.avgRecovery.toFixed(1).replace('.', ',')}
                <span className="text-xs font-normal">/5</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Skor pemulihan
              </p>
            </div>
          </div>
        </div>

        <div className="kala-card p-5 flex flex-col justify-between min-h-[136px]">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--muted)' }}>
            <Droplets className="w-3.5 h-3.5" />
            Hidrasi &amp; Energi
          </span>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {weekSummary.avgWaterGlasses.toFixed(1).replace('.', ',')}
                <span className="text-xs font-normal">/8</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Gelas air harian
              </p>
            </div>
            <div>
              <div className="text-2xl font-medium font-mono-num" style={{ color: 'var(--ink)' }}>
                {weekSummary.avgEnergy.toFixed(1).replace('.', ',')}
                <span className="text-xs font-normal">/5</span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Rata-rata energi
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Week Strip */}
      <div
        className="flex items-center gap-1.5 p-1.5 rounded-2xl border"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {weekDays.map((dk) => {
          const active = dk === selectedDate;
          const logged = logByDate.has(dk);
          return (
            <button
              key={dk}
              type="button"
              onClick={() => setSelectedDate(dk)}
              className="kala-interactive flex-1 py-2 rounded-xl flex flex-col items-center gap-0.5 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--mod-vitalitas-dot)' : 'transparent',
                color: active ? '#ffffff' : 'var(--ink)',
              }}
            >
              <span className="text-[11px] opacity-80">{getWeekdayShortId(dk)}</span>
              <span className="text-xs font-mono-num font-medium">{Number(dk.slice(8, 10))}</span>
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: active
                    ? '#ffffff'
                    : logged
                      ? 'var(--mod-vitalitas-dot)'
                      : 'transparent',
                }}
              />
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Daily Check-in Form */}
        <section className="lg:col-span-7 kala-card p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Check-in · {formatLongDateId(selectedDate)}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Skor hari ini: <strong className="font-mono-num">{livePreviewScore}/100</strong>
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-lg text-xs font-mono-num font-medium"
              style={{ backgroundColor: 'var(--mod-vitalitas-bg)', color: 'var(--mod-vitalitas-ink)' }}
            >
              {existing ? 'Tercatat' : 'Baru'}
            </span>
          </div>

          <form onSubmit={(e) => void handleSave(e)} className="space-y-5">
            {/* Energy & Recovery 1..5 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium inline-flex items-center gap-1.5" style={{ color: 'var(--secondary)' }}>
                    <Zap className="w-3.5 h-3.5" style={{ color: 'var(--mod-vitalitas-dot)' }} />
                    Tingkat Energi
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--ink)' }}>
                    {energyLevel}/5 · {ENERGY_LABELS[energyLevel - 1]}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEnergyLevel(lvl)}
                      className="kala-interactive h-10 rounded-xl border text-xs font-mono-num font-medium cursor-pointer"
                      style={{
                        backgroundColor: energyLevel === lvl ? 'var(--mod-vitalitas-dot)' : 'var(--raised)',
                        borderColor: energyLevel === lvl ? 'var(--mod-vitalitas-dot)' : 'var(--border)',
                        color: energyLevel === lvl ? '#ffffff' : 'var(--ink)',
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium" style={{ color: 'var(--secondary)' }}>
                    Pemulihan Otot
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--ink)' }}>
                    {recoveryScore}/5 · {RECOVERY_LABELS[recoveryScore - 1]}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setRecoveryScore(lvl)}
                      className="kala-interactive h-10 rounded-xl border text-xs font-mono-num font-medium cursor-pointer"
                      style={{
                        backgroundColor: recoveryScore === lvl ? 'var(--primary)' : 'var(--raised)',
                        borderColor: recoveryScore === lvl ? 'var(--primary)' : 'var(--border)',
                        color: recoveryScore === lvl ? 'var(--on-primary)' : 'var(--ink)',
                      }}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sleep & Water */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className="p-3.5 rounded-xl border space-y-2.5"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium" style={{ color: 'var(--secondary)' }}>
                    Durasi Tidur
                  </span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--ink)' }}>
                    {sleepHoursFormatted} jam
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSleepMinutes((m) => Math.max(180, m - 30))}
                    aria-label="Kurangi 30 menit tidur"
                    className="kala-interactive w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((sleepMinutes / 540) * 100))}%`,
                        backgroundColor: 'var(--primary)',
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSleepMinutes((m) => Math.min(720, m + 30))}
                    aria-label="Tambah 30 menit tidur"
                    className="kala-interactive w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                className="p-3.5 rounded-xl border space-y-2.5"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium" style={{ color: 'var(--secondary)' }}>
                    Hidrasi Air (Target 8 gelas)
                  </span>
                  <span className="font-mono-num font-semibold" style={{ color: 'var(--ink)' }}>
                    {waterGlasses} gelas ({(waterGlasses * 0.25).toFixed(2).replace('.', ',')} L)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWaterGlasses((g) => Math.max(0, g - 1))}
                    aria-label="Kurangi 1 gelas air"
                    className="kala-interactive w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex-1 grid grid-cols-8 gap-1">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`${idx + 1} gelas`}
                        onClick={() => setWaterGlasses(idx + 1)}
                        className="h-6 rounded-md cursor-pointer transition-colors"
                        style={{
                          backgroundColor:
                            idx < waterGlasses ? 'var(--mod-vitalitas-dot)' : 'var(--surface)',
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setWaterGlasses((g) => Math.min(20, g + 1))}
                    aria-label="Tambah 1 gelas air"
                    className="kala-interactive w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Training Focus */}
            <div className="space-y-2">
              <label className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Fokus Latihan Hari Ini
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TRAINING_FOCUS_OPTIONS.map((opt) => {
                  const active = trainingFocus === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTrainingFocus(active ? '' : opt)}
                      className="kala-interactive h-8 px-3 rounded-lg border text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--mod-vitalitas-bg)' : 'var(--surface)',
                        borderColor: active ? 'var(--mod-vitalitas-dot)' : 'var(--border)',
                        color: active ? 'var(--mod-vitalitas-ink)' : 'var(--secondary)',
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PR Highlight & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="vit-pr" className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                  Personal Record / Pencapaian (opsional)
                </label>
                <input
                  id="vit-pr"
                  type="text"
                  value={prHighlight}
                  onChange={(e) => setPrHighlight(e.target.value)}
                  placeholder="Contoh: Pull-up 12 rep / 5K 24:15"
                  className="kala-input w-full h-10 px-3 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="vit-note" className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                  Catatan kondisi tubuh
                </label>
                <input
                  id="vit-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: bahu kanan perlu peregangan"
                  className="kala-input w-full h-10 px-3 text-xs"
                />
              </div>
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
              style={{ backgroundColor: 'var(--mod-vitalitas-dot)', color: '#ffffff' }}
            >
              Simpan check-in vitalitas
            </button>
          </form>
        </section>

        {/* Right Column: 7-Day Vitality Bars + Recent PRs */}
        <div className="lg:col-span-5 space-y-5">
          <section className="kala-card p-5 space-y-4">
            <div>
              <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Grafik Skor Pekan Ini (Sen–Min)
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                Gabungan energi, tidur, hidrasi, dan pemulihan otot
              </p>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
              {weekSummary.dailyBars.map((bar) => (
                <button
                  key={bar.date}
                  type="button"
                  onClick={() => setSelectedDate(bar.date)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
                >
                  <span className="text-[10px] font-mono-num" style={{ color: 'var(--muted)' }}>
                    {bar.score > 0 ? bar.score : '—'}
                  </span>
                  <div
                    className="w-full max-w-[30px] rounded-t-lg transition-[height,background-color] duration-200"
                    style={{
                      height: `${Math.max(8, bar.score)}%`,
                      backgroundColor:
                        bar.date === selectedDate
                          ? 'var(--primary)'
                          : bar.score > 0
                            ? 'var(--mod-vitalitas-dot)'
                            : 'var(--raised)',
                    }}
                  />
                  <span
                    className="text-[11px]"
                    style={{
                      color: bar.date === selectedDate ? 'var(--ink)' : 'var(--muted)',
                      fontWeight: bar.date === selectedDate ? 600 : 400,
                    }}
                  >
                    {getWeekdayShortId(bar.date)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="kala-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4" style={{ color: 'var(--mod-vitalitas-dot)' }} />
              <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                Personal Record (PR) Terbaru
              </h2>
            </div>
            {weekSummary.recentPRs.length === 0 ? (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                Belum ada pencapaian PR dicatat. Isi kolom Personal Record saat check-in untuk mengarsipkan progres
                kekuatan atau staminamu.
              </p>
            ) : (
              <div className="space-y-2">
                {weekSummary.recentPRs.map((item) => (
                  <div
                    key={`${item.date}-${item.pr}`}
                    className="px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                    style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate" style={{ color: 'var(--ink)' }}>
                        {item.pr}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                        {item.focus}
                      </p>
                    </div>
                    <span className="font-mono-num shrink-0" style={{ color: 'var(--mod-vitalitas-dot)' }}>
                      {formatShortDateId(item.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="kala-card p-4 text-xs flex items-start gap-2.5" style={{ color: 'var(--secondary)' }}>
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--mod-vitalitas-dot)' }} />
            <span>
              Modul Vitalitas &amp; Latihan bersifat opsional dan dapat dinyalakan atau disembunyikan kapan saja melalui{' '}
              <Link to="/pengaturan" className="underline" style={{ color: 'var(--primary)' }}>
                Pengaturan
              </Link>
              .
            </span>
          </section>
        </div>
      </div>
    </div>
  );
}
