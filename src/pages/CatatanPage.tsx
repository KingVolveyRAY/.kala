import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, Pin, Plus, Search, Trash2 } from 'lucide-react';
import type { NoteRecord } from '@shared/schemas';
import { db } from '@/lib/db';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

const NOTE_COLORS: { id: NoteRecord['color']; label: string; bg: string; border: string }[] = [
  { id: 'default', label: 'Kertas', bg: 'var(--surface)', border: 'var(--border)' },
  { id: 'catatan', label: 'Lilac', bg: 'var(--mod-catatan-bg)', border: 'var(--mod-catatan-border)' },
  { id: 'keuangan', label: 'Mint', bg: 'var(--mod-keuangan-bg)', border: 'var(--mod-keuangan-border)' },
  { id: 'olahraga', label: 'Apricot', bg: 'var(--mod-olahraga-bg)', border: 'var(--mod-olahraga-border)' },
  { id: 'buku', label: 'Indigo', bg: 'var(--mod-buku-bg)', border: 'var(--mod-buku-border)' },
  { id: 'habit', label: 'Kuning', bg: 'var(--mod-habit-bg)', border: 'var(--mod-habit-border)' },
  { id: 'agenda', label: 'Biru', bg: 'var(--mod-agenda-bg)', border: 'var(--mod-agenda-border)' },
];

export default function CatatanPage() {
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftColor, setDraftColor] = useState<NoteRecord['color']>('default');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notes = useLiveQuery(() => db.notes.toArray(), [], []);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => !n.deletedAt && n.archived === showArchived)
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, search, showArchived]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId && !n.deletedAt) || null,
    [notes, activeId]
  );

  // Open first note automatically on desktop if none selected
  useEffect(() => {
    if (!activeId && filteredNotes.length > 0) {
      const first = filteredNotes[0];
      setActiveId(first.id);
      setDraftTitle(first.title);
      setDraftBody(first.body);
      setDraftColor(first.color);
    }
  }, [activeId, filteredNotes]);

  const selectNote = (n: NoteRecord) => {
    setActiveId(n.id);
    setDraftTitle(n.title);
    setDraftBody(n.body);
    setDraftColor(n.color);
    setSaveState('idle');
  };

  const createNewNote = async () => {
    const id = crypto.randomUUID();
    const created: NoteRecord = {
      id,
      title: '',
      body: '',
      color: 'default',
      pinned: false,
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deletedAt: null,
    };
    await upsertLocalEntity('note', created);
    setShowArchived(false);
    selectNote(created);
  };

  // Auto-save while typing per PRD 6.7
  const scheduleAutosave = (
    nextTitle: string,
    nextBody: string,
    nextColor: NoteRecord['color'],
    base: NoteRecord
  ) => {
    setSaveState('saving');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      await upsertLocalEntity('note', {
        ...base,
        title: nextTitle,
        body: nextBody,
        color: nextColor,
      });
      setSaveState('saved');
    }, 350);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Catatan
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Tersimpan otomatis saat mengetik dan dapat dicari tanpa internet
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowArchived((v) => !v);
              setActiveId(null);
            }}
            className="kala-interactive h-10 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: showArchived ? 'var(--raised)' : 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{showArchived ? 'Catatan aktif' : 'Arsip'}</span>
          </button>
          <button
            type="button"
            onClick={() => void createNewNote()}
            className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>Catatan baru</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List + Search */}
        <section className="lg:col-span-5 space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--muted)' }}
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau isi catatan"
              className="kala-input w-full h-11 pl-10 pr-3.5 text-sm"
            />
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState
              compact
              title={search ? 'Catatan tidak ditemukan' : showArchived ? 'Arsip masih kosong' : 'Belum ada catatan'}
              description={
                search
                  ? 'Coba kata kunci lain untuk mencari di judul maupun isi.'
                  : 'Mulai tulis catatan harian, daftar tugas, atau ide cepat.'
              }
              actionLabel={!search && !showArchived ? 'Buat catatan pertama' : undefined}
              onAction={!search && !showArchived ? () => void createNewNote() : undefined}
            />
          ) : (
            <div className="space-y-2">
              {filteredNotes.map((n) => {
                const style = NOTE_COLORS.find((c) => c.id === n.color) || NOTE_COLORS[0];
                const isSelected = n.id === activeId;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => selectNote(n)}
                    className="kala-interactive w-full text-left p-4 rounded-2xl border space-y-1 cursor-pointer"
                    style={{
                      backgroundColor: style.bg,
                      borderColor: isSelected ? 'var(--primary)' : style.border,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                        {n.title.trim() || 'Catatan tanpa judul'}
                      </p>
                      {n.pinned && (
                        <Pin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--primary)' }} strokeWidth={1.6} />
                      )}
                    </div>
                    <p className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--secondary)' }}>
                      {n.body.trim() || 'Kosong'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Auto-Save Editor */}
        <section className="lg:col-span-7 kala-card p-5">
          {!activeNote ? (
            <EmptyState
              compact
              title="Pilih atau buat catatan"
              description="Setiap perubahan tersimpan otomatis ke perangkat saat kamu mengetik."
              actionLabel="Catatan baru"
              onAction={() => void createNewNote()}
            />
          ) : (
            <div className="space-y-4">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-1.5">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={`Warna ${c.label}`}
                      aria-label={`Warna label ${c.label}`}
                      onClick={() => {
                        setDraftColor(c.id);
                        scheduleAutosave(draftTitle, draftBody, c.id, activeNote);
                      }}
                      className="w-6 h-6 rounded-full border cursor-pointer"
                      style={{
                        backgroundColor: c.bg,
                        borderColor: draftColor === c.id ? 'var(--primary)' : 'var(--border-strong)',
                        borderWidth: draftColor === c.id ? '2px' : '1px',
                      }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs mr-1" style={{ color: 'var(--muted)' }}>
                    {saveState === 'saving' ? 'Menyimpan...' : saveState === 'saved' ? 'Tersimpan' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void upsertLocalEntity('note', { ...activeNote, pinned: !activeNote.pinned })
                    }
                    className="kala-interactive h-9 px-2.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                    style={{
                      backgroundColor: activeNote.pinned ? 'var(--primary)' : 'var(--raised)',
                      color: activeNote.pinned ? 'var(--on-primary)' : 'var(--secondary)',
                    }}
                  >
                    <Pin className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{activeNote.pinned ? 'Disematkan' : 'Sematkan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await upsertLocalEntity('note', { ...activeNote, archived: !activeNote.archived });
                      setActiveId(null);
                    }}
                    className="kala-interactive h-9 px-2.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                  >
                    <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{activeNote.archived ? 'Pulihkan' : 'Arsipkan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await softDeleteLocalEntity('note', activeNote.id);
                      setActiveId(null);
                    }}
                    aria-label="Hapus catatan"
                    className="kala-interactive w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  scheduleAutosave(e.target.value, draftBody, draftColor, activeNote);
                }}
                placeholder="Judul catatan"
                className="w-full bg-transparent text-lg font-medium outline-none"
                style={{ color: 'var(--ink)' }}
              />

              <textarea
                rows={12}
                value={draftBody}
                onChange={(e) => {
                  setDraftBody(e.target.value);
                  scheduleAutosave(draftTitle, e.target.value, draftColor, activeNote);
                }}
                placeholder="Mulai mengetik di sini..."
                className="w-full bg-transparent text-sm leading-relaxed outline-none resize-y"
                style={{ color: 'var(--ink)' }}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
