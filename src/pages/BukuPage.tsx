import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Trash2 } from 'lucide-react';
import { calculateBookPercent, clampBookPage } from '@shared/calculations';
import type { BookRecord, ReadingLogRecord } from '@shared/schemas';
import { db } from '@/lib/db';
import { formatShortDateId, nowTimeHHmm, todayDateKey } from '@/lib/dates';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

const STATUS_LABELS: Record<BookRecord['status'], string> = {
  want: 'Ingin dibaca',
  reading: 'Sedang dibaca',
  finished: 'Selesai',
};

export default function BukuPage() {
  const [statusFilter, setStatusFilter] = useState<'all' | BookRecord['status']>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('240');
  const [currentPage, setCurrentPage] = useState('0');
  const [status, setStatus] = useState<BookRecord['status']>('reading');
  const [progressInputs, setProgressInputs] = useState<Record<string, string>>({});

  const books = useLiveQuery(() => db.books.toArray(), [], []);
  const readingLogs = useLiveQuery(() => db.readingLogs.toArray(), [], []);

  const filteredBooks = useMemo(
    () =>
      books
        .filter((b) => !b.deletedAt && (statusFilter === 'all' || b.status === statusFilter))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [books, statusFilter]
  );

  const logsByBook = useMemo(() => {
    const map = new Map<string, ReadingLogRecord[]>();
    for (const rl of readingLogs) {
      if (rl.deletedAt) continue;
      if (!map.has(rl.bookId)) map.set(rl.bookId, []);
      map.get(rl.bookId)!.push(rl);
    }
    for (const list of map.values()) {
      list.sort((a, b) => `${b.date}${b.time || ''}`.localeCompare(`${a.date}${a.time || ''}`));
    }
    return map;
  }, [readingLogs]);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = Number.parseInt(totalPages, 10);
    const currRaw = Number.parseInt(currentPage, 10) || 0;
    if (!title.trim() || !Number.isFinite(total) || total <= 0) return;

    const clamped = clampBookPage(currRaw, total);
    const finalStatus: BookRecord['status'] = clamped >= total ? 'finished' : status;
    const id = crypto.randomUUID();

    await upsertLocalEntity('book', {
      id,
      title: title.trim(),
      author: author.trim(),
      totalPages: total,
      currentPage: clamped,
      status: finalStatus,
    });

    if (clamped > 0) {
      await upsertLocalEntity('readingLog', {
        id: crypto.randomUUID(),
        bookId: id,
        page: clamped,
        date: todayDateKey(),
        time: nowTimeHHmm(),
      });
    }

    setTitle('');
    setAuthor('');
    setCurrentPage('0');
    setFormOpen(false);
  };

  const handleUpdateProgress = async (book: BookRecord) => {
    const raw = Number.parseInt(progressInputs[book.id] ?? String(book.currentPage), 10);
    if (!Number.isFinite(raw) || raw < 0) return;
    const clamped = clampBookPage(raw, book.totalPages);
    const nextStatus: BookRecord['status'] =
      clamped >= book.totalPages ? 'finished' : clamped > 0 ? 'reading' : book.status;

    await upsertLocalEntity('book', {
      ...book,
      currentPage: clamped,
      status: nextStatus,
    });
    await upsertLocalEntity('readingLog', {
      id: crypto.randomUUID(),
      bookId: book.id,
      page: clamped,
      date: todayDateKey(),
      time: nowTimeHHmm(),
    });
    setProgressInputs((prev) => ({ ...prev, [book.id]: String(clamped) }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Buku
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Pantau progres halaman dan riwayat baca per tanggal
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer self-start"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          <Plus className="w-4 h-4" strokeWidth={1.8} />
          <span>Tambah buku</span>
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'reading', 'want', 'finished'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className="kala-interactive h-9 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: statusFilter === st ? 'var(--primary)' : 'var(--raised)',
              color: statusFilter === st ? 'var(--on-primary)' : 'var(--secondary)',
            }}
          >
            {st === 'all' ? 'Semua' : STATUS_LABELS[st]}
          </button>
        ))}
      </div>

      {formOpen && (
        <section className="kala-card p-5">
          <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Judul buku"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="kala-input h-11 px-3 text-sm"
            />
            <input
              type="text"
              placeholder="Penulis"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="kala-input h-11 px-3 text-sm"
            />
            <input
              type="number"
              min={1}
              max={20000}
              placeholder="Total halaman"
              value={totalPages}
              onChange={(e) => setTotalPages(e.target.value)}
              className="kala-input h-11 px-3 text-sm font-mono-num"
            />
            <input
              type="number"
              min={0}
              max={Number(totalPages) || 20000}
              placeholder="Halaman sekarang"
              value={currentPage}
              onChange={(e) => setCurrentPage(e.target.value)}
              className="kala-input h-11 px-3 text-sm font-mono-num"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BookRecord['status'])}
              className="kala-input h-11 px-3 text-xs"
            >
              <option value="reading">Sedang dibaca</option>
              <option value="want">Ingin dibaca</option>
              <option value="finished">Selesai</option>
            </select>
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
                Simpan buku
              </button>
            </div>
          </form>
        </section>
      )}

      {filteredBooks.length === 0 ? (
        <EmptyState
          title="Rak bacaan masih kosong"
          description="Tambahkan buku yang sedang atau ingin kamu baca beserta total halamannya."
          actionLabel="Tambah buku pertama"
          onAction={() => setFormOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBooks.map((book) => {
            const pct = calculateBookPercent(book.currentPage, book.totalPages);
            const logs = (logsByBook.get(book.id) || []).slice(0, 4);
            const inputVal = progressInputs[book.id] ?? String(book.currentPage);

            return (
              <article key={book.id} className="kala-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className="inline-block text-[11px] px-2 py-0.5 rounded-md font-medium mb-1.5"
                      style={{
                        backgroundColor: 'var(--mod-buku-bg)',
                        color: 'var(--mod-buku-ink)',
                      }}
                    >
                      {STATUS_LABELS[book.status]}
                    </span>
                    <h2 className="text-base font-medium truncate" style={{ color: 'var(--ink)' }}>
                      {book.title}
                    </h2>
                    {book.author && (
                      <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                        {book.author}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void softDeleteLocalEntity('book', book.id)}
                    aria-label={`Hapus ${book.title}`}
                    className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span style={{ color: 'var(--secondary)' }}>
                      Halaman {book.currentPage} dari {book.totalPages}
                    </span>
                    <span className="font-medium" style={{ color: 'var(--ink)' }}>
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--raised)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: 'var(--mod-buku-dot)' }}
                    />
                  </div>
                </div>

                {/* Update Page Row */}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={book.totalPages}
                    value={inputVal}
                    onChange={(e) =>
                      setProgressInputs((prev) => ({ ...prev, [book.id]: e.target.value }))
                    }
                    aria-label={`Perbarui halaman ${book.title}`}
                    className="kala-input h-10 w-28 px-3 text-sm font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => void handleUpdateProgress(book)}
                    className="kala-interactive h-10 px-3.5 rounded-xl text-xs font-medium cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--ink)' }}
                  >
                    Catat progres
                  </button>
                </div>

                {/* Progress History */}
                {logs.length > 0 && (
                  <div className="pt-2 border-t space-y-1" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                      Riwayat terbaru
                    </p>
                    {logs.map((l) => (
                      <div key={l.id} className="flex justify-between text-xs font-mono-num" style={{ color: 'var(--secondary)' }}>
                        <span>{formatShortDateId(l.date)}</span>
                        <span>Hal {l.page}</span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
