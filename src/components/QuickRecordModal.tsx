import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'motion/react';
import { X, RotateCcw } from 'lucide-react';
import { clampBookPage, formatRupiah } from '@shared/calculations';
import { db } from '@/lib/db';
import { combineDateTimeToIso, nowTimeHHmm, todayDateKey } from '@/lib/dates';
import {
  undoLocalMutation,
  upsertLocalEntity,
  type LocalMutationReceipt,
} from '@/lib/sync-engine';

export type QuickRecordType =
  | 'expense'
  | 'income'
  | 'workout'
  | 'event'
  | 'note'
  | 'reading'
  | 'habit';

const RECORD_TABS: { id: QuickRecordType; label: string }[] = [
  { id: 'expense', label: 'Pengeluaran' },
  { id: 'income', label: 'Pemasukan' },
  { id: 'workout', label: 'Olahraga' },
  { id: 'event', label: 'Agenda' },
  { id: 'note', label: 'Catatan' },
  { id: 'reading', label: 'Progres baca' },
  { id: 'habit', label: 'Kebiasaan' },
];

export interface UndoToastItem {
  id: string;
  label: string;
  receipts: LocalMutationReceipt<{ id: string }>[];
}

interface QuickRecordModalProps {
  open: boolean;
  initialType?: QuickRecordType | null;
  defaultDate?: string;
  onClose: () => void;
  onSaved: (toast: UndoToastItem) => void;
}

export function QuickRecordModal({
  open,
  initialType,
  defaultDate,
  onClose,
  onSaved,
}: QuickRecordModalProps) {
  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const books = useLiveQuery(() => db.books.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const lastTypeMeta = useLiveQuery(() => db.meta.get('lastQuickType'), [], undefined);

  const [type, setType] = useState<QuickRecordType>('expense');
  const [date, setDate] = useState<string>(defaultDate || todayDateKey());
  const [time, setTime] = useState<string>(nowTimeHHmm());

  // Form fields
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [sport, setSport] = useState('Lari');
  const [durationMin, setDurationMin] = useState('30');
  const [distanceKm, setDistanceKm] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [bookId, setBookId] = useState('');
  const [bookPage, setBookPage] = useState('');
  const [habitId, setHabitId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const primaryInputRef = useRef<HTMLInputElement | null>(null);

  const activeCategories = useMemo(
    () =>
      categories.filter(
        (c) => !c.deletedAt && c.type === (type === 'income' ? 'income' : 'expense')
      ),
    [categories, type]
  );
  const activeBooks = useMemo(() => books.filter((b) => !b.deletedAt), [books]);
  const activeHabits = useMemo(() => habits.filter((h) => !h.deletedAt), [habits]);

  // Initialize modal state when opened
  useEffect(() => {
    if (!open) return;
    const remembered = (lastTypeMeta?.value as QuickRecordType | undefined) || 'expense';
    setType(initialType || remembered);
    setDate(defaultDate || todayDateKey());
    setTime(nowTimeHHmm());
    setAmountStr('');
    setNote('');
    setDistanceKm('');
    setEventTitle('');
    setEventEndTime('');
    setEventLocation('');
    setNoteTitle('');
    setNoteBody('');
    setError(null);
    setTimeout(() => primaryInputRef.current?.focus(), 60);
  }, [open, initialType, defaultDate, lastTypeMeta]);

  useEffect(() => {
    if (activeCategories.length > 0 && !activeCategories.some((c) => c.id === categoryId)) {
      setCategoryId(activeCategories[0].id);
    }
  }, [activeCategories, categoryId]);

  useEffect(() => {
    if (activeBooks.length > 0 && !activeBooks.some((b) => b.id === bookId)) {
      const reading = activeBooks.find((b) => b.status === 'reading') || activeBooks[0];
      setBookId(reading.id);
      setBookPage(String(Math.min(reading.totalPages, reading.currentPage + 10)));
    }
  }, [activeBooks, bookId]);

  useEffect(() => {
    if (activeHabits.length > 0 && !activeHabits.some((h) => h.id === habitId)) {
      setHabitId(activeHabits[0].id);
    }
  }, [activeHabits, habitId]);

  const handleSelectType = (next: QuickRecordType) => {
    setType(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await db.meta.put({ key: 'lastQuickType', value: type });

    try {
      if (type === 'expense' || type === 'income') {
        const cleanDigits = amountStr.replace(/[^\d]/g, '');
        const amount = Number.parseInt(cleanDigits, 10);
        if (!Number.isFinite(amount) || amount <= 0) {
          setError('Masukkan nominal rupiah yang valid');
          return;
        }
        let chosenCat = categoryId;
        if (!chosenCat) {
          const fallbackCatId = crypto.randomUUID();
          await upsertLocalEntity('category', {
            id: fallbackCatId,
            name: type === 'income' ? 'Pemasukan' : 'Lainnya',
            type,
            icon: 'tag',
          });
          chosenCat = fallbackCatId;
        }
        const receipt = await upsertLocalEntity('transaction', {
          id: crypto.randomUUID(),
          type,
          amount,
          categoryId: chosenCat,
          date,
          time,
          note: note.trim(),
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `${type === 'expense' ? 'Pengeluaran' : 'Pemasukan'} ${formatRupiah(amount)} dicatat`,
          receipts: [receipt],
        });
        onClose();
        return;
      }

      if (type === 'workout') {
        const mins = Number.parseInt(durationMin, 10);
        if (!sport.trim() || !Number.isFinite(mins) || mins <= 0) {
          setError('Isi jenis olahraga dan durasi dalam menit');
          return;
        }
        const distNum = distanceKm.trim() ? Number.parseFloat(distanceKm.replace(',', '.')) : null;
        const distanceM = distNum !== null && Number.isFinite(distNum) && distNum >= 0 ? Math.round(distNum * 1000) : null;
        const receipt = await upsertLocalEntity('workout', {
          id: crypto.randomUUID(),
          sport: sport.trim(),
          durationMin: mins,
          distanceM,
          date,
          time,
          note: note.trim(),
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `${sport.trim()} (${mins} menit) dicatat`,
          receipts: [receipt],
        });
        onClose();
        return;
      }

      if (type === 'event') {
        if (!eventTitle.trim()) {
          setError('Judul agenda wajib diisi');
          return;
        }
        const startAt = combineDateTimeToIso(date, time || '09:00');
        const endAt = eventEndTime ? combineDateTimeToIso(date, eventEndTime) : null;
        const receipt = await upsertLocalEntity('event', {
          id: crypto.randomUUID(),
          title: eventTitle.trim(),
          startAt,
          endAt,
          location: eventLocation.trim(),
          remindAt: startAt,
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `Agenda "${eventTitle.trim()}" disimpan`,
          receipts: [receipt],
        });
        onClose();
        return;
      }

      if (type === 'note') {
        if (!noteTitle.trim() && !noteBody.trim()) {
          setError('Tulis judul atau isi catatan terlebih dahulu');
          return;
        }
        const receipt = await upsertLocalEntity('note', {
          id: crypto.randomUUID(),
          title: noteTitle.trim() || 'Catatan cepat',
          body: noteBody.trim(),
          color: 'default',
          pinned: false,
          archived: false,
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `Catatan "${noteTitle.trim() || 'Catatan cepat'}" disimpan`,
          receipts: [receipt],
        });
        onClose();
        return;
      }

      if (type === 'reading') {
        const selectedBook = activeBooks.find((b) => b.id === bookId);
        if (!selectedBook) {
          setError('Tambahkan buku terlebih dahulu di halaman Buku');
          return;
        }
        const rawPage = Number.parseInt(bookPage, 10);
        if (!Number.isFinite(rawPage) || rawPage < 0) {
          setError('Masukkan nomor halaman yang valid');
          return;
        }
        const clamped = clampBookPage(rawPage, selectedBook.totalPages);
        const nextStatus = clamped >= selectedBook.totalPages ? 'finished' : 'reading';

        const r1 = await upsertLocalEntity('book', {
          ...selectedBook,
          currentPage: clamped,
          status: nextStatus,
        });
        const r2 = await upsertLocalEntity('readingLog', {
          id: crypto.randomUUID(),
          bookId: selectedBook.id,
          page: clamped,
          date,
          time,
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `Progres ${selectedBook.title} diperbarui ke halaman ${clamped}`,
          receipts: [r1, r2],
        });
        onClose();
        return;
      }

      if (type === 'habit') {
        const selectedHabit = activeHabits.find((h) => h.id === habitId);
        if (!selectedHabit) {
          setError('Buat kebiasaan terlebih dahulu di halaman Kebiasaan');
          return;
        }
        const existingLog = await db.habitLogs
          .where('[habitId+date]')
          .equals([selectedHabit.id, date])
          .first();
        if (existingLog && !existingLog.deletedAt) {
          setError('Kebiasaan ini sudah dicentang pada tanggal tersebut');
          return;
        }
        const receipt = await upsertLocalEntity('habitLog', {
          id: existingLog?.id || crypto.randomUUID(),
          habitId: selectedHabit.id,
          date,
        });
        onSaved({
          id: crypto.randomUUID(),
          label: `Kebiasaan "${selectedHabit.name}" dicentang`,
          receipts: [receipt],
        });
        onClose();
      }
    } catch {
      setError('Gagal menyimpan data lokal. Coba lagi.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
          style={{ backgroundColor: 'rgba(20, 18, 28, 0.45)' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Catat cepat"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            {/* Drag handle on mobile */}
            <div className="sm:hidden flex justify-center -mt-2 mb-1">
              <span className="w-10 h-1 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-medium" style={{ color: 'var(--ink)' }}>
                  Catat cepat
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                  Langsung tersimpan ke perangkat meski tanpa internet
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup jendela catat"
                className="kala-interactive w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Type Selector */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Jenis catatan">
              {RECORD_TABS.map((tab) => {
                const active = tab.id === type;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectType(tab.id)}
                    className="kala-interactive min-h-9 px-3 rounded-xl text-xs font-medium cursor-pointer border"
                    style={{
                      backgroundColor: active ? 'var(--primary)' : 'var(--raised)',
                      color: active ? 'var(--on-primary)' : 'var(--secondary)',
                      borderColor: active ? 'var(--primary)' : 'var(--border)',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {(type === 'expense' || type === 'income') && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="qr-amount" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                      Nominal (Rupiah)
                    </label>
                    <div className="relative">
                      <span
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium font-mono-num"
                        style={{ color: 'var(--muted)' }}
                      >
                        Rp
                      </span>
                      <input
                        ref={primaryInputRef}
                        id="qr-amount"
                        type="text"
                        inputMode="numeric"
                        placeholder="20.000"
                        value={amountStr}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/[^\d]/g, '');
                          setAmountStr(digits ? Number(digits).toLocaleString('id-ID') : '');
                        }}
                        className="kala-input w-full h-12 pl-10 pr-4 text-lg font-medium font-mono-num"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="qr-cat" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                        Kategori
                      </label>
                      <select
                        id="qr-cat"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="kala-input w-full h-11 px-3 text-sm"
                      >
                        {activeCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="qr-date" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                        Tanggal &amp; Jam
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="qr-date"
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="kala-input flex-1 h-11 px-2.5 text-xs font-mono-num"
                        />
                        <input
                          type="time"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          aria-label="Jam"
                          className="kala-input w-24 h-11 px-2 text-xs font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="qr-note" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                      Keterangan (opsional)
                    </label>
                    <input
                      id="qr-note"
                      type="text"
                      placeholder="Contoh: Makan siang warteg"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="kala-input w-full h-11 px-3.5 text-sm"
                    />
                  </div>
                </>
              )}

              {type === 'workout' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="qr-sport" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                      Jenis olahraga
                    </label>
                    <input
                      ref={primaryInputRef}
                      id="qr-sport"
                      type="text"
                      placeholder="Lari, bersepeda, angkat beban"
                      value={sport}
                      onChange={(e) => setSport(e.target.value)}
                      className="kala-input w-full h-11 px-3.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="qr-dur" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                        Durasi (menit)
                      </label>
                      <input
                        id="qr-dur"
                        type="number"
                        min={1}
                        max={600}
                        value={durationMin}
                        onChange={(e) => setDurationMin(e.target.value)}
                        className="kala-input w-full h-11 px-3.5 text-sm font-mono-num"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="qr-dist" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                        Jarak km (opsional)
                      </label>
                      <input
                        id="qr-dist"
                        type="text"
                        inputMode="decimal"
                        placeholder="3.5"
                        value={distanceKm}
                        onChange={(e) => setDistanceKm(e.target.value)}
                        className="kala-input w-full h-11 px-3.5 text-sm font-mono-num"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      aria-label="Tanggal olahraga"
                      className="kala-input h-11 px-3 text-xs font-mono-num"
                    />
                    <input
                      type="text"
                      placeholder="Catatan singkat"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="kala-input h-11 px-3 text-sm"
                    />
                  </div>
                </>
              )}

              {type === 'event' && (
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="qr-ev-title" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                      Judul agenda
                    </label>
                    <input
                      ref={primaryInputRef}
                      id="qr-ev-title"
                      type="text"
                      placeholder="Contoh: Bimbingan tugas akhir"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="kala-input w-full h-11 px-3.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-xs" style={{ color: 'var(--secondary)' }}>Tanggal</label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="kala-input w-full h-11 px-2 text-xs font-mono-num"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs" style={{ color: 'var(--secondary)' }}>Mulai</label>
                      <input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="kala-input w-full h-11 px-2 text-xs font-mono-num"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs" style={{ color: 'var(--secondary)' }}>Selesai</label>
                      <input
                        type="time"
                        value={eventEndTime}
                        onChange={(e) => setEventEndTime(e.target.value)}
                        className="kala-input w-full h-11 px-2 text-xs font-mono-num"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Lokasi (opsional)"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    className="kala-input w-full h-11 px-3.5 text-sm"
                  />
                </>
              )}

              {type === 'note' && (
                <>
                  <input
                    ref={primaryInputRef}
                    type="text"
                    placeholder="Judul catatan"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    className="kala-input w-full h-11 px-3.5 text-sm font-medium"
                  />
                  <textarea
                    rows={4}
                    placeholder="Tulis catatan harian atau ide di sini"
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    className="kala-input w-full p-3.5 text-sm resize-none"
                  />
                </>
              )}

              {type === 'reading' && (
                <>
                  {activeBooks.length === 0 ? (
                    <p className="text-xs p-3 rounded-xl" style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}>
                      Belum ada buku di rak bacaan. Tambahkan buku di halaman Buku terlebih dahulu.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <label htmlFor="qr-book" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                          Pilih buku
                        </label>
                        <select
                          id="qr-book"
                          value={bookId}
                          onChange={(e) => {
                            setBookId(e.target.value);
                            const bk = activeBooks.find((b) => b.id === e.target.value);
                            if (bk) setBookPage(String(bk.currentPage));
                          }}
                          className="kala-input w-full h-11 px-3 text-sm"
                        >
                          {activeBooks.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.title} ({b.currentPage}/{b.totalPages} hal)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label htmlFor="qr-page" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                            Sampai halaman
                          </label>
                          <input
                            ref={primaryInputRef}
                            id="qr-page"
                            type="number"
                            min={0}
                            max={activeBooks.find((b) => b.id === bookId)?.totalPages || 9999}
                            value={bookPage}
                            onChange={(e) => setBookPage(e.target.value)}
                            className="kala-input w-full h-11 px-3.5 text-sm font-mono-num"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                            Tanggal
                          </label>
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="kala-input w-full h-11 px-3 text-xs font-mono-num"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {type === 'habit' && (
                <>
                  {activeHabits.length === 0 ? (
                    <p className="text-xs p-3 rounded-xl" style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}>
                      Belum ada daftar kebiasaan. Tambahkan kebiasaan di halaman Kebiasaan.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label htmlFor="qr-habit" className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                          Pilih kebiasaan
                        </label>
                        <select
                          id="qr-habit"
                          value={habitId}
                          onChange={(e) => setHabitId(e.target.value)}
                          className="kala-input w-full h-11 px-3 text-sm"
                        >
                          {activeHabits.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium" style={{ color: 'var(--secondary)' }}>
                          Tanggal centang
                        </label>
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="kala-input w-full h-11 px-3 text-xs font-mono-num"
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              {error && (
                <p
                  role="alert"
                  className="text-xs px-3 py-2 rounded-xl"
                  style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
                >
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="kala-interactive min-h-11 px-4 rounded-xl text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="kala-interactive min-h-11 px-5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
                >
                  Simpan
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 5-second Undo Toast Banner (PRD 6.3)
 */
export function UndoToast({
  toast,
  onDismiss,
}: {
  toast: UndoToastItem | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, 5000);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  const handleUndo = async () => {
    if (!toast) return;
    for (const r of [...toast.receipts].reverse()) {
      await undoLocalMutation(r);
    }
    onDismiss();
  };

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 16, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--dock-bg)',
            color: 'var(--dock-fg)',
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <span className="text-xs font-medium truncate">{toast.label}</span>
          <button
            type="button"
            onClick={() => void handleUndo()}
            className="kala-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium shrink-0 cursor-pointer"
            style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: 'var(--dock-fg)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Urungkan</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
