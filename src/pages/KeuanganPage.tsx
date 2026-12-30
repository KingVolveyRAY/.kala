import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Download, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { evaluateMonthlyBudget, formatRupiah } from '@shared/calculations';
import type { TransactionRecord } from '@shared/schemas';
import { db } from '@/lib/db';
import { downloadTransactionsCsv } from '@/lib/csv';
import { currentMonthKey, formatMonthYearId, formatShortDateId, nowTimeHHmm, todayDateKey } from '@/lib/dates';
import { softDeleteLocalEntity, upsertLocalEntity } from '@/lib/sync-engine';
import { EmptyState } from '@/components/EmptyState';

export default function KeuanganPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Transaction form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayDateKey());
  const [note, setNote] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  // Budget & Category modals
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense');

  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const transactions = useLiveQuery(() => db.transactions.toArray(), [], []);
  const budgets = useLiveQuery(() => db.budgets.toArray(), [], []);

  const activeCategories = useMemo(() => categories.filter((c) => !c.deletedAt), [categories]);
  const categoryNames = useMemo(
    () => new Map(activeCategories.map((c) => [c.id, c.name])),
    [activeCategories]
  );

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => !t.deletedAt && t.date.startsWith(month))
        .sort((a, b) => `${b.date}${b.time || ''}`.localeCompare(`${a.date}${a.time || ''}`)),
    [transactions, month]
  );

  const filteredTransactions = useMemo(
    () =>
      monthTransactions.filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && t.categoryId !== categoryFilter) return false;
        return true;
      }),
    [monthTransactions, typeFilter, categoryFilter]
  );

  const totalIncome = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const totalExpense = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [monthTransactions]
  );
  const netBalance = totalIncome - totalExpense;

  const budgetStatus = useMemo(
    () => evaluateMonthlyBudget(transactions, budgets, month, null),
    [transactions, budgets, month]
  );

  const openAddForm = () => {
    setEditingId(null);
    setTxType('expense');
    setAmountStr('');
    const firstExp = activeCategories.find((c) => c.type === 'expense');
    setCategoryId(firstExp?.id || '');
    setDate(todayDateKey());
    setNote('');
    setFormOpen(true);
  };

  const openEditForm = (tx: TransactionRecord) => {
    setEditingId(tx.id);
    setTxType(tx.type);
    setAmountStr(tx.amount.toLocaleString('id-ID'));
    setCategoryId(tx.categoryId);
    setDate(tx.date);
    setNote(tx.note);
    setFormOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseInt(amountStr.replace(/[^\d]/g, ''), 10);
    if (!Number.isFinite(amount) || amount <= 0) return;

    const chosenCat =
      categoryId || activeCategories.find((c) => c.type === txType)?.id || activeCategories[0]?.id;
    if (!chosenCat) return;

    const existing = editingId ? transactions.find((t) => t.id === editingId) : undefined;
    await upsertLocalEntity('transaction', {
      id: editingId || crypto.randomUUID(),
      type: txType,
      amount,
      categoryId: chosenCat,
      date,
      time: existing?.time || nowTimeHHmm(),
      note: note.trim(),
      createdAt: existing?.createdAt,
    });
    setFormOpen(false);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number.parseInt(budgetInput.replace(/[^\d]/g, ''), 10);
    if (!Number.isFinite(amount) || amount <= 0) return;
    const existing = budgets.find((b) => !b.deletedAt && b.month === month && !b.categoryId);
    await upsertLocalEntity('budget', {
      id: existing?.id || crypto.randomUUID(),
      month,
      amount,
      categoryId: null,
      createdAt: existing?.createdAt,
    });
    setBudgetOpen(false);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await upsertLocalEntity('category', {
      id: crypto.randomUUID(),
      name: newCatName.trim(),
      type: newCatType,
      icon: 'tag',
    });
    setNewCatName('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight" style={{ color: 'var(--ink)' }}>
            Keuangan
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Transaksi, kategori, dan anggaran bulanan · {formatMonthYearId(month)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Pilih bulan"
            className="kala-input h-10 px-3 text-xs font-mono-num"
          />
          <button
            type="button"
            onClick={() => setCatOpen((v) => !v)}
            className="kala-interactive h-10 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <Tag className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Kategori</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTransactionsCsv(filteredTransactions, categoryNames, `kala-keuangan-${month}.csv`)
            }
            className="kala-interactive h-10 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="kala-interactive h-10 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
            <span>Transaksi</span>
          </button>
        </div>
      </div>

      {/* Budget Alert Banner (80% / 100% per PRD 6.4) */}
      {(budgetStatus.level === 'warning80' || budgetStatus.level === 'exceeded100') && (
        <div
          role="alert"
          className="rounded-2xl border p-4 flex items-start gap-3"
          style={{
            backgroundColor:
              budgetStatus.level === 'exceeded100' ? 'var(--danger-bg)' : 'var(--warning-bg)',
            borderColor: 'var(--border)',
            color: budgetStatus.level === 'exceeded100' ? 'var(--danger)' : 'var(--warning)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
          <div className="text-xs leading-relaxed">
            <span className="font-medium">
              {budgetStatus.level === 'exceeded100'
                ? 'Anggaran bulanan tercapai 100%.'
                : 'Pengeluaran melewati 80% anggaran bulan ini.'}
            </span>{' '}
            Terpakai {formatRupiah(budgetStatus.spent)} ({budgetStatus.percent}%) dari batas{' '}
            {formatRupiah(budgetStatus.budgetAmount)}.
          </div>
        </div>
      )}

      {/* 3 Summary Stat Cards (Harmonious Editorial Pastels) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--mod-olahraga-bg)',
            borderColor: 'var(--mod-olahraga-border)',
            color: 'var(--mod-olahraga-ink)',
          }}
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-olahraga-dot)' }} />
            Pengeluaran bulan ini
          </p>
          <p className="text-2xl font-medium font-mono-num mt-2">
            {formatRupiah(totalExpense)}
          </p>
        </div>

        <div
          className="rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--mod-keuangan-bg)',
            borderColor: 'var(--mod-keuangan-border)',
            color: 'var(--mod-keuangan-ink)',
          }}
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-keuangan-dot)' }} />
            Pemasukan bulan ini
          </p>
          <p className="text-2xl font-medium font-mono-num mt-2">
            {formatRupiah(totalIncome)}
          </p>
        </div>

        <div
          className="rounded-2xl border p-5"
          style={{
            backgroundColor: 'var(--mod-buku-bg)',
            borderColor: 'var(--mod-buku-border)',
            color: 'var(--mod-buku-ink)',
          }}
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--mod-buku-dot)' }} />
            Selisih bersih
          </p>
          <p
            className="text-2xl font-medium font-mono-num mt-2"
            style={{ color: netBalance >= 0 ? 'var(--mod-buku-ink)' : 'var(--danger)' }}
          >
            {formatRupiah(netBalance)}
          </p>
        </div>
      </div>

      {/* Monthly Budget Card */}
      <section className="kala-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
              Anggaran {formatMonthYearId(month)}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
              {budgetStatus.level === 'unset'
                ? 'Atur batas pengeluaran bulanan untuk mendapat pengingat pada 80% dan 100%.'
                : `Sisa anggaran ${formatRupiah(budgetStatus.remaining)} dari ${formatRupiah(budgetStatus.budgetAmount)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBudgetInput(budgetStatus.budgetAmount ? budgetStatus.budgetAmount.toLocaleString('id-ID') : '2.000.000');
              setBudgetOpen((v) => !v);
            }}
            className="kala-interactive h-9 px-3 rounded-xl text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--raised)', color: 'var(--ink)' }}
          >
            {budgetStatus.level === 'unset' ? 'Atur anggaran' : 'Ubah'}
          </button>
        </div>

        {budgetStatus.level !== 'unset' && (
          <div className="space-y-1.5">
            <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--raised)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, budgetStatus.percent)}%`,
                  backgroundColor:
                    budgetStatus.level === 'exceeded100'
                      ? 'var(--danger)'
                      : budgetStatus.level === 'warning80'
                        ? 'var(--warning)'
                        : 'var(--mod-keuangan-dot)',
                }}
              />
            </div>
            <div className="flex justify-between text-xs font-mono-num" style={{ color: 'var(--muted)' }}>
              <span>Terpakai {formatRupiah(budgetStatus.spent)}</span>
              <span>{budgetStatus.percent}%</span>
            </div>
          </div>
        )}

        {budgetOpen && (
          <form onSubmit={handleSaveBudget} className="pt-2 flex flex-wrap items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={budgetInput}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, '');
                setBudgetInput(digits ? Number(digits).toLocaleString('id-ID') : '');
              }}
              placeholder="2.000.000"
              className="kala-input h-10 px-3 text-sm font-mono-num w-48"
            />
            <button
              type="submit"
              className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            >
              Simpan anggaran
            </button>
          </form>
        )}
      </section>

      {/* Custom Category Manager (collapsible) */}
      {catOpen && (
        <section className="kala-card p-5 space-y-4">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            Kelola kategori
          </h2>
          <form onSubmit={handleAddCategory} className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder="Nama kategori baru"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="kala-input h-10 px-3 text-sm flex-1 min-w-[180px]"
            />
            <select
              value={newCatType}
              onChange={(e) => setNewCatType(e.target.value as 'expense' | 'income')}
              className="kala-input h-10 px-3 text-xs"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <button
              type="submit"
              className="kala-interactive h-10 px-4 rounded-xl text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            >
              Tambah
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {activeCategories.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs"
                style={{ backgroundColor: 'var(--raised)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              >
                <span>{c.name}</span>
                <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
                  ({c.type === 'income' ? 'Masuk' : 'Keluar'})
                </span>
                <button
                  type="button"
                  onClick={() => void softDeleteLocalEntity('category', c.id)}
                  aria-label={`Hapus kategori ${c.name}`}
                  className="cursor-pointer opacity-70 hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Add / Edit Transaction Form */}
      {formOpen && (
        <section className="kala-card p-5 space-y-4">
          <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            {editingId ? 'Ubah transaksi' : 'Tambah transaksi'}
          </h2>
          <form onSubmit={handleSaveTx} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={txType}
              onChange={(e) => {
                const next = e.target.value as 'expense' | 'income';
                setTxType(next);
                const first = activeCategories.find((c) => c.type === next);
                if (first) setCategoryId(first.id);
              }}
              className="kala-input h-11 px-3 text-sm"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Nominal (Rp)"
              value={amountStr}
              onChange={(e) => {
                const d = e.target.value.replace(/[^\d]/g, '');
                setAmountStr(d ? Number(d).toLocaleString('id-ID') : '');
              }}
              className="kala-input h-11 px-3 text-sm font-mono-num"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="kala-input h-11 px-3 text-sm"
            >
              {activeCategories
                .filter((c) => c.type === txType)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="kala-input h-11 px-3 text-xs font-mono-num"
            />
            <input
              type="text"
              placeholder="Keterangan"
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
                Simpan
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & Transaction List */}
      <section className="kala-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className="kala-interactive h-9 px-3 rounded-xl text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: typeFilter === t ? 'var(--primary)' : 'var(--raised)',
                  color: typeFilter === t ? 'var(--on-primary)' : 'var(--secondary)',
                }}
              >
                {t === 'all' ? 'Semua' : t === 'expense' ? 'Pengeluaran' : 'Pemasukan'}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori"
            className="kala-input h-9 px-3 text-xs"
          >
            <option value="all">Semua kategori</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {filteredTransactions.length === 0 ? (
          <EmptyState
            compact
            title="Belum ada transaksi di filter ini"
            description="Catat pemasukan atau pengeluaran untuk melihat ringkasan keuangan bulanan."
            actionLabel="Tambah transaksi"
            onAction={openAddForm}
          />
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {filteredTransactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--ink)' }}>
                    {tx.note || categoryNames.get(tx.categoryId) || 'Transaksi'}
                  </p>
                  <p className="text-xs mt-0.5 font-mono-num" style={{ color: 'var(--muted)' }}>
                    {formatShortDateId(tx.date)}
                    {tx.time ? ` · ${tx.time}` : ''} · {categoryNames.get(tx.categoryId) || 'Lainnya'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-sm font-medium font-mono-num"
                    style={{ color: tx.type === 'income' ? 'var(--positive)' : 'var(--ink)' }}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatRupiah(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditForm(tx)}
                    aria-label="Ubah transaksi"
                    className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--secondary)' }}
                  >
                    <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void softDeleteLocalEntity('transaction', tx.id)}
                    aria-label="Hapus transaksi"
                    className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--raised)', color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
