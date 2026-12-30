import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { addDays, summarizeWeeklyWorkouts } from '@shared/calculations';
import { db } from '@/lib/db';
import { formatShortDateId, getWeekdayShortId, nowTimeHHmm, todayDateKey } from '@/lib/dates';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

export default function KesehatanPage() {
  const [weekRef, setWeekRef] = useState(todayDateKey());
  const [sport, setSport] = useState('Lari');
  const [durationMin, setDurationMin] = useState('30');
  const [distanceKm, setDistanceKm] = useState('');
  const [date, setDate] = useState(todayDateKey());
  const [note, setNote] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  const workouts = useLiveQuery(() => db.workouts.toArray(), [], []);
  const workoutGoals = useLiveQuery(() => db.workoutGoals.toArray(), [], []);

  const currentGoalRecord = workoutGoals.find((g) => !g.deletedAt);
  const goalSessions = currentGoalRecord?.sessionsPerWeek ?? 3;

  const summary = useMemo(
    () => summarizeWeeklyWorkouts(workouts, weekRef, goalSessions),
    [workouts, weekRef, goalSessions]
  );

  const maxDayMin = Math.max(30, ...summary.dailyMinutes.map((d) => d.minutes));

  const sortedWorkouts = useMemo(
    () =>
      workouts
        .filter((w) => !w.deletedAt)
        .sort((a, b) => `${b.date}${b.time || ''}`.localeCompare(`${a.date}${a.time || ''}`)),
    [workouts]
  );

  const handleUpdateGoal = async (nextGoal: number) => {
    const clamped = Math.max(1, Math.min(14, nextGoal));
    await upsertLocalEntity('workoutGoal', {
      id: currentGoalRecord?.id || crypto.randomUUID(),
      sessionsPerWeek: clamped,
      createdAt: currentGoalRecord?.createdAt,
    });
  };

  const handleAddWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number.parseInt(durationMin, 10);
    if (!sport.trim() || !Number.isFinite(mins) || mins <= 0) return;
    const dist = distanceKm.trim() ? Number.parseFloat(distanceKm.replace(',', '.')) : null;
    await upsertLocalEntity('workout', {
      id: crypto.randomUUID(),
      sport: sport.trim(),
      durationMin: mins,
      distanceM: dist !== null && Number.isFinite(dist) && dist >= 0 ? Math.round(dist * 1000) : null,
      date,
      time: nowTimeHHmm(),
      note: note.trim(),
    });
    setDistanceKm('');
    setNote('');
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Kesehatan &amp; Olahraga
          </h1>
          <p className="text-xs mt-0.5 font-mono-num" style={{ color: 'var(--muted)' }}>
            Pekan {formatShortDateId(summary.weekStart)} – {formatShortDateId(summary.weekEnd)} (Senin–Minggu)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekRef((d) => addDays(d, -7))}
            aria-label="Pekan sebelumnya"
            className="kala-interactive w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--secondary)' }}
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setWeekRef((d) => addDays(d, 7))}
            aria-label="Pekan berikutnya"
            className="kala-interactive w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--secondary)' }}
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>Catat olahraga</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="rounded-2xl p-5 border"
          style={{
            backgroundColor: 'var(--mod-olahraga-bg)',
            borderColor: 'var(--mod-olahraga-border)',
            color: 'var(--mod-olahraga-ink)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Target sesi pekan ini</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleUpdateGoal(goalSessions - 1)}
                className="w-7 h-7 rounded-lg text-xs font-mono-num cursor-pointer"
                style={{ backgroundColor: 'rgba(255,255,255,0.45)' }}
                aria-label="Kurangi target sesi"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => void handleUpdateGoal(goalSessions + 1)}
                className="w-7 h-7 rounded-lg text-xs font-mono-num cursor-pointer"
                style={{ backgroundColor: 'rgba(255,255,255,0.45)' }}
                aria-label="Tambah target sesi"
              >
                +
              </button>
            </div>
          </div>
          <p className="text-2xl font-medium font-mono-num mt-2">
            {summary.sessions} dari {summary.goalSessions} sesi
          </p>
        </div>

        <div className="kala-card p-5">
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Total durasi pekan ini
          </p>
          <p className="text-2xl font-medium font-mono-num mt-2" style={{ color: 'var(--ink)' }}>
            {summary.totalMinutes} menit
          </p>
        </div>

        <div className="kala-card p-5">
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Total jarak pekan ini
          </p>
          <p className="text-2xl font-medium font-mono-num mt-2" style={{ color: 'var(--ink)' }}>
            {(summary.totalDistanceM / 1000).toFixed(1).replace('.', ',')} km
          </p>
        </div>
      </div>

      {/* Add Form */}
      {formOpen && (
        <section className="kala-card p-5">
          <form onSubmit={handleAddWorkout} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Jenis olahraga (Lari, Sepeda)"
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="kala-input h-11 px-3 text-sm"
            />
            <input
              type="number"
              min={1}
              max={600}
              placeholder="Durasi (menit)"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              className="kala-input h-11 px-3 text-sm font-mono-num"
            />
            <input
              type="text"
              inputMode="decimal"
              placeholder="Jarak km (opsional)"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              className="kala-input h-11 px-3 text-sm font-mono-num"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="kala-input h-11 px-3 text-xs font-mono-num"
            />
            <input
              type="text"
              placeholder="Catatan singkat"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="kala-input h-11 px-3 text-sm"
            />
            <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="kala-interactive h-10 px-4 rounded-xl text-xs cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                Batal
              </button>
              <button
                type="submit"
                className="kala-interactive h-10 px-5 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                Simpan sesi
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Weekly Minutes Bar Chart (Mon - Sun) */}
      <section className="kala-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Menit olahraga per hari
          </h2>
          <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
            Senin – Minggu
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
          {summary.dailyMinutes.map((day) => {
            const pct = day.minutes > 0 ? Math.max(10, Math.round((day.minutes / maxDayMin) * 100)) : 4;
            return (
              <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
                  {day.minutes > 0 ? `${day.minutes}m` : ''}
                </span>
                <div className="w-full max-w-[44px] h-28 flex items-end justify-center">
                  <div
                    className="w-full rounded-t-lg"
                    style={{
                      height: `${pct}%`,
                      backgroundColor:
                        day.minutes > 0 ? 'var(--mod-olahraga-dot)' : 'var(--raised)',
                    }}
                  />
                </div>
                <span className="text-xs" style={{ color: 'var(--secondary)' }}>
                  {getWeekdayShortId(day.date)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workout History */}
      <section className="kala-card p-5 space-y-3">
        <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          Riwayat sesi olahraga
        </h2>
        {sortedWorkouts.length === 0 ? (
          <EmptyState
            compact
            title="Belum ada sesi olahraga"
            description="Catat olahraga ringan maupun berat untuk membangun rutinitas mingguan."
            actionLabel="Catat olahraga pertama"
            onAction={() => setFormOpen(true)}
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {sortedWorkouts.map((w) => (
              <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                    {w.sport}
                  </p>
                  <p className="text-xs mt-0.5 font-mono-num" style={{ color: 'var(--muted)' }}>
                    {formatShortDateId(w.date)} · {w.durationMin} menit
                    {w.distanceM ? ` · ${(w.distanceM / 1000).toFixed(1).replace('.', ',')} km` : ''}
                    {w.note ? ` · ${w.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void softDeleteLocalEntity('workout', w.id)}
                  aria-label="Hapus sesi olahraga"
                  className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
