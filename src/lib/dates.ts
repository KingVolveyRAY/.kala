import { addDays, formatDateKey, getIsoWeekday, parseDateKey } from '@shared/calculations';

const ID_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const ID_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const ISO_WEEKDAYS_ID = [
  { day: 1, short: 'Sen', letter: 'S', full: 'Senin' },
  { day: 2, short: 'Sel', letter: 'S', full: 'Selasa' },
  { day: 3, short: 'Rab', letter: 'R', full: 'Rabu' },
  { day: 4, short: 'Kam', letter: 'K', full: 'Kamis' },
  { day: 5, short: 'Jum', letter: 'J', full: 'Jumat' },
  { day: 6, short: 'Sab', letter: 'S', full: 'Sabtu' },
  { day: 7, short: 'Min', letter: 'M', full: 'Minggu' },
] as const;

export function todayDateKey(tz = 'Asia/Jakarta'): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: tz,
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '12';
    const d = parts.find((p) => p.type === 'day')?.value ?? '31';
    return `${y}-${m}-${d}`;
  } catch {
    return formatDateKey(new Date());
  }
}

export function currentMonthKey(tz = 'Asia/Jakarta'): string {
  return todayDateKey(tz).slice(0, 7);
}

export function nowTimeHHmm(tz = 'Asia/Jakarta'): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: tz,
    }).format(new Date());
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export function getTimeGreeting(tz = 'Asia/Jakarta'): string {
  const hh = Number(nowTimeHHmm(tz).slice(0, 2));
  if (hh >= 4 && hh < 11) return 'Selamat pagi';
  if (hh >= 11 && hh < 15) return 'Selamat siang';
  if (hh >= 15 && hh < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatLongDateId(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const wd = ID_DAYS[dt.getUTCDay()];
  const day = dt.getUTCDate();
  const month = ID_MONTHS[dt.getUTCMonth()];
  const year = dt.getUTCFullYear();
  return `${wd}, ${day} ${month} ${year}`;
}

export function formatShortDateId(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${dt.getUTCDate()} ${ID_MONTHS_SHORT[dt.getUTCMonth()]}`;
}

export function formatMonthYearId(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${ID_MONTHS[(m || 1) - 1]} ${y}`;
}

export function getWeekdayShortId(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return ID_DAYS_SHORT[dt.getUTCDay()];
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

/**
 * Generates a 35 or 42 cell Monday-first calendar grid for YYYY-MM.
 */
export function getMonthCalendarGrid(monthKey: string): CalendarCell[] {
  const [year, month] = monthKey.split('-').map(Number);
  const firstDayKey = `${year}-${String(month).padStart(2, '0')}-01`;
  const firstIso = getIsoWeekday(firstDayKey); // 1=Mon..7=Sun
  const startKey = addDays(firstDayKey, -(firstIso - 1));

  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totalSlots = firstIso - 1 + lastDate > 35 ? 42 : 35;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const dk = addDays(startKey, i);
    cells.push({
      dateKey: dk,
      dayNumber: Number(dk.slice(8, 10)),
      inCurrentMonth: dk.startsWith(monthKey),
    });
  }
  return cells;
}

export function formatIsoTimeJakarta(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '00:00';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(dt);
  } catch {
    return '00:00';
  }
}

export function combineDateTimeToIso(dateKey: string, timeHHmm: string): string {
  // Asia/Jakarta is UTC+07:00 (no DST)
  return new Date(`${dateKey}T${timeHHmm}:00+07:00`).toISOString();
}
