import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, Lock, LockOpen, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { db } from '@/lib/db';
import {
  decryptImportantInfo,
  encryptImportantInfo,
  type ImportantInfoPlain,
} from '@/lib/crypto';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

interface DecryptedRow {
  id: string;
  plain: ImportantInfoPlain;
}

export default function InfoPentingPage() {
  const encryptedRows = useLiveQuery(() => db.importantInfos.toArray(), [], []);
  const activeEncrypted = encryptedRows.filter((r) => !r.deletedAt);

  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [decryptedItems, setDecryptedItems] = useState<DecryptedRow[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  // Add item form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Nomor darurat');
  const [value, setValue] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isFirstSetup = activeEncrypted.length === 0;

  useEffect(() => {
    if (!unlockedKey) {
      setDecryptedItems([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const results: DecryptedRow[] = [];
      for (const row of activeEncrypted) {
        try {
          const plain = await decryptImportantInfo(row, unlockedKey);
          results.push({ id: row.id, plain });
        } catch {
          // Skip rows encrypted with a different passphrase
        }
      }
      if (!cancelled) setDecryptedItems(results);
    })();
    return () => {
      cancelled = true;
    };
  }, [unlockedKey, encryptedRows]);

  const handleUnlockOrSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passphrase.length < 6) {
      setAuthError('Frasa sandi minimal 6 karakter.');
      return;
    }

    if (isFirstSetup) {
      if (passphrase !== confirmPassphrase) {
        setAuthError('Konfirmasi frasa sandi tidak cocok.');
        return;
      }
      setUnlockedKey(passphrase);
      setPassphrase('');
      setConfirmPassphrase('');
      return;
    }

    // Verify passphrase against first stored record
    try {
      await decryptImportantInfo(activeEncrypted[0], passphrase);
      setUnlockedKey(passphrase);
      setPassphrase('');
    } catch {
      setAuthError('Frasa sandi salah. Data terenkripsi tidak dapat dibuka.');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockedKey || !title.trim() || !value.trim()) return;
    const enc = await encryptImportantInfo(
      {
        title: title.trim(),
        category,
        value: value.trim(),
        dueDate: dueDate || undefined,
        note: note.trim() || undefined,
      },
      unlockedKey
    );

    await upsertLocalEntity('importantInfo', {
      id: crypto.randomUUID(),
      ciphertext: enc.ciphertext,
      iv: enc.iv,
      salt: enc.salt,
    });

    setTitle('');
    setValue('');
    setDueDate('');
    setNote('');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Informasi penting
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Dienkripsi di perangkat dengan AES-256-GCM sebelum disimpan atau disinkronkan
          </p>
        </div>

        {unlockedKey && (
          <button
            type="button"
            onClick={() => setUnlockedKey(null)}
            className="kala-interactive h-10 px-4 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer self-start"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <Lock className="w-4 h-4" strokeWidth={1.5} />
            <span>Kunci brankas</span>
          </button>
        )}
      </div>

      {/* Zero-Knowledge Security Warning (PRD 6.10 mandatory) */}
      <div
        className="rounded-2xl border p-4 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--warning-bg)',
          borderColor: 'var(--border)',
          color: 'var(--warning)',
        }}
      >
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
        <p className="text-xs leading-relaxed">
          <span className="font-medium">Enkripsi ujung-ke-ujung di perangkat.</span> Kunci diturunkan dari frasa
          sandi Anda dan tidak pernah dikirim ke server. Jika frasa sandi lupa, data di brankas ini tidak dapat
          dipulihkan.
        </p>
      </div>

      {!unlockedKey ? (
        <section className="kala-card p-6 max-w-md space-y-4">
          <div className="flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--raised)', color: 'var(--primary)' }}
            >
              <Lock className="w-5 h-5" strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                {isFirstSetup ? 'Buat frasa sandi brankas' : 'Buka brankas terenkripsi'}
              </h2>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                {isFirstSetup
                  ? 'Gunakan frasa sandi khusus yang mudah Anda ingat.'
                  : `${activeEncrypted.length} data terenkripsi tersimpan aman.`}
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlockOrSetup} className="space-y-3">
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Frasa sandi (minimal 6 karakter)"
              className="kala-input w-full h-11 px-3.5 text-sm"
            />
            {isFirstSetup && (
              <input
                type="password"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Ulangi frasa sandi"
                className="kala-input w-full h-11 px-3.5 text-sm"
              />
            )}
            {authError && (
              <p
                role="alert"
                className="text-xs px-3 py-2 rounded-xl"
                style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}
              >
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="kala-interactive w-full h-11 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            >
              <LockOpen className="w-4 h-4" strokeWidth={1.6} />
              <span>{isFirstSetup ? 'Aktifkan brankas' : 'Buka brankas'}</span>
            </button>
          </form>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Add Encrypted Entry */}
          <section className="lg:col-span-5 kala-card p-5 space-y-4">
            <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
              Simpan data baru
            </h2>
            <form onSubmit={handleAddItem} className="space-y-3">
              <input
                type="text"
                placeholder="Judul (contoh: Polis Kesehatan, Kontak Darurat)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="kala-input w-full h-11 px-3.5 text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="kala-input w-full h-11 px-3 text-sm"
              >
                <option value="Nomor darurat">Nomor darurat</option>
                <option value="Nomor polis">Nomor polis</option>
                <option value="Dokumen & jatuh tempo">Dokumen &amp; jatuh tempo</option>
                <option value="Lainnya">Lainnya</option>
              </select>
              <input
                type="text"
                placeholder="Nomor / isi penting"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="kala-input w-full h-11 px-3.5 text-sm font-mono-num"
              />
              <div className="space-y-1">
                <label className="text-xs" style={{ color: 'var(--muted)' }}>
                  Tanggal jatuh tempo (opsional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="kala-input w-full h-11 px-3 text-xs font-mono-num"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Catatan tambahan (opsional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="kala-input w-full p-3 text-sm resize-none"
              />
              <button
                type="submit"
                className="kala-interactive w-full h-11 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
              >
                <Plus className="w-4 h-4" strokeWidth={1.8} />
                <span>Enkripsi &amp; simpan</span>
              </button>
            </form>
          </section>

          {/* Decrypted List */}
          <section className="lg:col-span-7 space-y-3">
            {decryptedItems.length === 0 ? (
              <EmptyState
                compact
                title="Brankas masih kosong"
                description="Tambahkan nomor darurat, polis, atau tenggat dokumen penting. Semua dienkripsi sebelum keluar dari perangkat."
              />
            ) : (
              decryptedItems.map((item) => (
                <article key={item.id} className="kala-card p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <span
                      className="inline-block text-[11px] px-2 py-0.5 rounded-md"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                    >
                      {item.plain.category}
                    </span>
                    <h3 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                      {item.plain.title}
                    </h3>
                    <p className="text-sm font-mono-num break-all" style={{ color: 'var(--primary)' }}>
                      {item.plain.value}
                    </p>
                    {item.plain.dueDate && (
                      <p className="text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
                        Jatuh tempo: {item.plain.dueDate}
                      </p>
                    )}
                    {item.plain.note && (
                      <p className="text-xs" style={{ color: 'var(--secondary)' }}>
                        {item.plain.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopy(item.id, item.plain.value)}
                      className="kala-interactive h-9 px-2.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                    >
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{copiedId === item.id ? 'Tersalin' : 'Salin'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void softDeleteLocalEntity('importantInfo', item.id)}
                      aria-label="Hapus item terenkripsi"
                      className="kala-interactive w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}
