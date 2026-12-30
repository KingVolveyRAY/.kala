import type { TransactionRecord } from '@shared/schemas';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTransactionsCsv(
  transactions: TransactionRecord[],
  categoryNames: Map<string, string>,
  filename: string
): void {
  const header = ['Tanggal', 'Jam', 'Jenis', 'Kategori', 'Nominal (Rp)', 'Keterangan'];
  const rows = transactions
    .filter((t) => !t.deletedAt)
    .sort((a, b) => `${b.date}${b.time || ''}`.localeCompare(`${a.date}${a.time || ''}`))
    .map((t) => [
      t.date,
      t.time || '',
      t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      categoryNames.get(t.categoryId) || 'Lainnya',
      t.amount,
      t.note || '',
    ]);

  const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(csv, filename, 'text/csv;charset=utf-8;');
}

export function downloadJsonBackup(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  triggerDownload(json, filename, 'application/json;charset=utf-8;');
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
