import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Heart,
  Moon,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { addDays, calculateHabitStreak, getIsoWeekday } from '@shared/calculations';
import type { HabitRecord } from '@shared/schemas';
import { db } from '@/lib/db';
import { formatShortDateId, ISO_WEEKDAYS_ID, todayDateKey } from '@/lib/dates';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

const HABIT_ICONS = [
  { id: 'check-circle', label: 'Centang', Icon: CheckCircle2 },
  { id: 'droplets', label: 'Air', Icon: Droplets },
  { id: 'book-open', label: 'Baca', Icon: BookOpen },
  { id: 'sun', label: 'Pagi', Icon: Sun },
  { id: 'dumbbell', label: 'Latihan', Icon: Dumbbell },
  { id: 'heart', label: 'Sehat', Icon: Heart },
  { id: 'moon', label: 'Tidur', Icon: Moon },
] as const;

function renderHabitIcon(id: string) {
  const found = HABIT_ICONS.find((i) => i.id === id) || HABIT_ICONS[0];
  const Comp = found.Icon;
  return <Comp className="w-4 h-4" strokeWidth={1.6} />;
}

export default function KebiasaanPage() {
  const today = todayDateKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('check-circle');
  const [activeDays, setActiveDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);

  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const habitLogs = useLiveQuery(() => db.habitLogs.toArray(), [], []);

  const activeHabits = useMemo(() => habits.filter((h) => !h.deletedAt), [habits]);

  const logByKey = useMemo(() => {
    const map = new Map<string, string>(); // `${habitId}|${date}` -> logId
    for (const l of habitLogs) {
      if (!l.deletedAt) map.set(`${l.habitId}|${l.date}`, l.id);
    }
    return map;
  }, [habitLogs]);

  const last28Days = useMemo(
    () => Array.from({ length: 28 }, (_, i) => addDays(today, -(27 - i))),
    [today]
  );

  const selectedWeekday = getIsoWeekday(selectedDate);

  const toggleDayInForm = (day: number) => {
    setActiveDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await upsertLocalEntity('habit', {
      id: crypto.randomUUID(),
      name: name.trim(),
      icon,
      activeDays,
    });
    setName('');
    setActiveDays([1, 2, 3, 4, 5, 6, 7]);
    setFormOpen(false);
  };

  const toggleHabitCheck = async (habit: HabitRecord, date: string) => {
    const key = `${habit.id}|${date}`;
    const existingLogId = logByKey.get(key);
    if (existingLogId) {
      await softDeleteLocalEntity('habitLog', existingLogId);
      return;
    }
    // Guarantee single record per (habitId, date)
    const anyRecord = await db.habitLogs.where('[habitId+date]').equals([habit.id, date]).first();
    await upsertLocalEntity('habitLog', {
      id: anyRecord?.id || crypto.randomUUID(),
      habitId: habit.id,
      date,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Kebiasaan
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Checklist harian, streak otomatis, dan kalender konsistensi (hari nonaktif tidak memutus streak)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Tanggal checklist"
            className="kala-input h-10 px-3 text-xs font-mono-num"
          />
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>Kebiasaan baru</span>
          </button>
        </div>
      </div>

      {formOpen && (
        <section className="kala-card p-5 space-y-4">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Tambah kebiasaan
          </h2>
          <form onSubmit={handleAddHabit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Nama kebiasaan (contoh: Baca 15 menit)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="kala-input h-11 px-3.5 text-sm"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                {HABIT_ICONS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIcon(id)}
                    aria-label={label}
                    className="kala-interactive w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: icon === id ? 'var(--primary)' : 'var(--raised)',
                      borderColor: icon === id ? 'var(--primary)' : 'var(--border)',
                      color: icon === id ? 'var(--on-primary)' : 'var(--secondary)',
                    }}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                Hari aktif
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ISO_WEEKDAYS_ID.map((w) => {
                  const active = activeDays.includes(w.day);
                  return (
                    <button
                      key={w.day}
                      type="button"
                      onClick={() => toggleDayInForm(w.day)}
                      className="kala-interactive h-9 px-3 rounded-xl border text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--mod-habit-bg)' : 'var(--raised)',
                        borderColor: active ? 'var(--mod-habit-dot)' : 'var(--border)',
                        color: active ? 'var(--mod-habit-ink)' : 'var(--muted)',
                      }}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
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
                Simpan
              </button>
            </div>
          </form>
        </section>
      )}

      {activeHabits.length === 0 ? (
        <EmptyState
          title="Belum ada kebiasaan yang dipantau"
          description="Tambahkan kebiasaan kecil harian atau mingguan untuk melacak konsistensi dan streak."
          actionLabel="Buat kebiasaan pertama"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeHabits.map((h) => {
            const isChecked = logByKey.has(`${h.id}|${selectedDate}`);
            const isScheduledToday = h.activeDays.includes(selectedWeekday);
            const streak = calculateHabitStreak(h, habitLogs, today);

            return (
              <article key={h.id} className="kala-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => void toggleHabitCheck(h, selectedDate)}
                      aria-pressed={isChecked}
                      aria-label={`${isChecked ? 'Batalkan' : 'Centang'} ${h.name} pada ${formatShortDateId(selectedDate)}`}
                      className="kala-interactive w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: isChecked ? 'var(--primary)' : 'var(--mod-habit-bg)',
                        borderColor: isChecked ? 'var(--primary)' : 'var(--mod-habit-border)',
                        color: isChecked ? 'var(--on-primary)' : 'var(--mod-habit-ink)',
                      }}
                    >
                      {isChecked ? <Check className="w-5 h-5" strokeWidth={2} /> : renderHabitIcon(h.icon)}
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                        {h.name}
                      </h2>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                        {h.activeDays.length === 7
                          ? 'Setiap hari'
                          : ISO_WEEKDAYS_ID.filter((w) => h.activeDays.includes(w.day))
                              .map((w) => w.short)
                              .join(', ')}
                        {!isScheduledToday ? ' · Hari libur kebiasaan' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono-num font-medium"
                      style={{
                        backgroundColor: 'var(--mod-habit-bg)',
                        color: 'var(--mod-habit-ink)',
                      }}
                    >
                      <Flame className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>{streak} hr</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void softDeleteLocalEntity('habit', h.id)}
                      aria-label={`Hapus ${h.name}`}
                      className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                {/* 28-day consistency calendar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs" style={{ color: 'var(--muted)' }}>
                    <span>Konsistensi 28 hari terakhir</span>
                    <span className="font-mono-num">
                      {last28Days.filter((d) => logByKey.has(`${h.id}|${d}`)).length}/28
                    </span>
                  </div>
                  <div className="grid grid-cols-14 gap-1">
                    {last28Days.map((dk) => {
                      const done = logByKey.has(`${h.id}|${dk}`);
                      const scheduled = h.activeDays.includes(getIsoWeekday(dk));
                      return (
                        <button
                          key={dk}
                          type="button"
                          title={`${formatShortDateId(dk)} — ${done ? 'Selesai' : scheduled ? 'Belum' : 'Nonaktif'}`}
                          onClick={() => void toggleHabitCheck(h, dk)}
                          className="h-5 rounded cursor-pointer border"
                          style={{
                            backgroundColor: done
                              ? 'var(--mod-habit-dot)'
                              : scheduled
                                ? 'var(--raised)'
                                : 'transparent',
                            borderColor: dk === selectedDate ? 'var(--primary)' : 'var(--border)',
                            opacity: scheduled || done ? 1 : 0.4,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
