import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { extractLocalDate } from '@shared/calculations';
import { db } from '@/lib/db';
import {
  combineDateTimeToIso,
  formatIsoTimeJakarta,
  formatLongDateId,
  todayDateKey,
} from '@/lib/dates';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

export default function AgendaPage() {
  const today = todayDateKey();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [remindBeforeMin, setRemindBeforeMin] = useState('30');

  const events = useLiveQuery(() => db.events.toArray(), [], []);

  const activeEvents = useMemo(
    () => events.filter((e) => !e.deletedAt).sort((a, b) => a.startAt.localeCompare(b.startAt)),
    [events]
  );

  const todayEvents = useMemo(
    () => activeEvents.filter((e) => extractLocalDate(e.startAt) === today),
    [activeEvents, today]
  );

  const upcomingEvents = useMemo(
    () => activeEvents.filter((e) => extractLocalDate(e.startAt) > today),
    [activeEvents, today]
  );

  const pastEvents = useMemo(
    () => activeEvents.filter((e) => extractLocalDate(e.startAt) < today).reverse(),
    [activeEvents, today]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const startAt = combineDateTimeToIso(date, startTime || '09:00');
    const endAt = endTime ? combineDateTimeToIso(date, endTime) : null;
    const remMin = Number.parseInt(remindBeforeMin, 10);
    const remindAt =
      Number.isFinite(remMin) && remMin > 0
        ? new Date(new Date(startAt).getTime() - remMin * 60_000).toISOString()
        : null;

    await upsertLocalEntity('event', {
      id: crypto.randomUUID(),
      title: title.trim(),
      startAt,
      endAt,
      location: location.trim(),
      remindAt,
    });
    setTitle('');
    setLocation('');
    setEndTime('');
    setFormOpen(false);
  };

  const renderGroup = (heading: string, list: typeof activeEvents, emptyMsg?: string) => (
    <section className="kala-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          {heading}
        </h2>
        <span className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
          {list.length} acara
        </span>
      </div>
      {list.length === 0 ? (
        emptyMsg ? (
          <EmptyState
            compact
            title={emptyMsg}
            description="Tambahkan jadwal pertemuan, tenggat tugas, atau pengingat pribadi."
            actionLabel="Buat agenda"
            onAction={() => setFormOpen(true)}
          />
        ) : (
          <p className="text-xs py-2" style={{ color: 'var(--muted)' }}>
            Belum ada acara di daftar ini.
          </p>
        )
      ) : (
        <div className="space-y-2">
          {list.map((ev) => {
            const dk = extractLocalDate(ev.startAt);
            return (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl border flex items-start justify-between gap-3"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-medium shrink-0"
                    style={{
                      backgroundColor: 'var(--mod-agenda-bg)',
                      color: 'var(--mod-agenda-ink)',
                    }}
                  >
                    {formatIsoTimeJakarta(ev.startAt)}
                    {ev.endAt ? `–${formatIsoTimeJakarta(ev.endAt)}` : ''}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                      {ev.title}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--secondary)' }}>
                      {formatLongDateId(dk)}
                    </p>
                    {ev.location && (
                      <p
                        className="text-xs mt-1 inline-flex items-center gap-1"
                        style={{ color: 'var(--muted)' }}
                      >
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{ev.location}</span>
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void softDeleteLocalEntity('event', ev.id)}
                  aria-label="Hapus agenda"
                  className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
                  style={{ backgroundColor: 'var(--surface)', color: 'var(--danger)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Agenda
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Acara hari ini dan jadwal mendatang
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer self-start"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          <Plus className="w-4 h-4" strokeWidth={1.8} />
          <span>Agenda baru</span>
        </button>
      </div>

      {formOpen && (
        <section className="kala-card p-5">
          <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <input
              type="text"
              placeholder="Judul acara"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="kala-input h-11 px-3 text-sm sm:col-span-2"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="kala-input h-11 px-3 text-xs font-mono-num"
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              aria-label="Jam mulai"
              className="kala-input h-11 px-3 text-xs font-mono-num"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              aria-label="Jam selesai"
              className="kala-input h-11 px-3 text-xs font-mono-num"
            />
            <select
              value={remindBeforeMin}
              onChange={(e) => setRemindBeforeMin(e.target.value)}
              aria-label="Pengingat"
              className="kala-input h-11 px-3 text-xs"
            >
              <option value="0">Tanpa pengingat</option>
              <option value="15">15 menit sebelumnya</option>
              <option value="30">30 menit sebelumnya</option>
              <option value="60">1 jam sebelumnya</option>
            </select>
            <input
              type="text"
              placeholder="Lokasi (opsional)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="kala-input h-11 px-3 text-sm sm:col-span-2 lg:col-span-4"
            />
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="kala-interactive h-11 px-4 rounded-xl text-xs cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                Batal
              </button>
              <button
                type="submit"
                className="kala-interactive h-11 px-5 rounded-xl text-xs font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                Simpan
              </button>
            </div>
          </form>
        </section>
      )}

      {renderGroup('Hari ini', todayEvents, 'Belum ada agenda hari ini')}
      {renderGroup('Mendatang', upcomingEvents)}
      {pastEvents.length > 0 && renderGroup('Sebelumnya', pastEvents.slice(0, 10))}
    </div>
  );
}
