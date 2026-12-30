import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, BellRing, Calendar, CheckSquare, Wallet, X } from 'lucide-react';
import { evaluateMonthlyBudget, formatRupiah, getIsoWeekday } from '@shared/calculations';
import { db } from '@/lib/db';
import { currentMonthKey, formatIsoTimeJakarta, todayDateKey } from '@/lib/dates';

export interface InAppNotification {
  id: string;
  kind: 'budget' | 'agenda' | 'habit';
  title: string;
  body: string;
  route: string;
  severity: 'info' | 'warning' | 'danger';
}

export function useNotificationsData() {
  const today = todayDateKey();
  const month = currentMonthKey();
  const weekday = getIsoWeekday(today);

  const transactions = useLiveQuery(() => db.transactions.toArray(), [], []);
  const budgets = useLiveQuery(() => db.budgets.toArray(), [], []);
  const events = useLiveQuery(() => db.events.toArray(), [], []);
  const habits = useLiveQuery(() => db.habits.toArray(), [], []);
  const habitLogs = useLiveQuery(() => db.habitLogs.where('date').equals(today).toArray(), [today], []);
  const readMeta = useLiveQuery(() => db.meta.get('readNotificationIds'), [], undefined);

  const readIds = useMemo(
    () => new Set<string>(Array.isArray(readMeta?.value) ? (readMeta.value as string[]) : []),
    [readMeta]
  );

  const items = useMemo<InAppNotification[]>(() => {
    const list: InAppNotification[] = [];

    const budgetStatus = evaluateMonthlyBudget(transactions, budgets, month, null);
    if (budgetStatus.level === 'exceeded100') {
      list.push({
        id: `budget-100-${month}`,
        kind: 'budget',
        title: 'Anggaran bulan ini terlampaui',
        body: `Terpakai ${formatRupiah(budgetStatus.spent)} (${budgetStatus.percent}%) dari ${formatRupiah(budgetStatus.budgetAmount)}`,
        route: '/keuangan',
        severity: 'danger',
      });
    } else if (budgetStatus.level === 'warning80') {
      list.push({
        id: `budget-80-${month}`,
        kind: 'budget',
        title: 'Anggaran mendekati batas',
        body: `Sudah terpakai ${budgetStatus.percent}%. Sisa ${formatRupiah(budgetStatus.remaining)} untuk bulan ini`,
        route: '/keuangan',
        severity: 'warning',
      });
    }

    const todayEvents = events
      .filter((e) => !e.deletedAt && e.startAt.startsWith(today))
      .sort((a, b) => a.startAt.localeCompare(b.startAt));

    for (const ev of todayEvents.slice(0, 3)) {
      list.push({
        id: `agenda-${ev.id}-${today}`,
        kind: 'agenda',
        title: ev.title,
        body: `Hari ini pukul ${formatIsoTimeJakarta(ev.startAt)}${ev.location ? ` · ${ev.location}` : ''}`,
        route: '/agenda',
        severity: 'info',
      });
    }

    const doneHabitIds = new Set(habitLogs.filter((l) => !l.deletedAt).map((l) => l.habitId));
    const pendingHabits = habits.filter(
      (h) => !h.deletedAt && h.activeDays.includes(weekday) && !doneHabitIds.has(h.id)
    );

    if (pendingHabits.length > 0) {
      list.push({
        id: `habit-pending-${today}-${pendingHabits.length}`,
        kind: 'habit',
        title: `${pendingHabits.length} kebiasaan belum dicentang`,
        body: pendingHabits
          .slice(0, 2)
          .map((h) => h.name)
          .join(', '),
        route: '/kebiasaan',
        severity: 'info',
      });
    }

    return list;
  }, [transactions, budgets, events, habits, habitLogs, month, today, weekday]);

  const unreadCount = items.filter((i) => !readIds.has(i.id)).length;

  const markAllRead = async () => {
    const next = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    await db.meta.put({ key: 'readNotificationIds', value: next });
  };

  return { items, unreadCount, readIds, markAllRead };
}

export function NotificationsButton() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const { items, unreadCount, readIds, markAllRead } = useNotificationsData();

  const handleEnableBrowserReminder = async () => {
    if (typeof Notification === 'undefined') {
      setPushStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
    if (perm === 'granted') {
      new Notification('.kala', {
        body: 'Pengingat harian aktif di perangkat ini.',
        icon: '/icons/icon-192.png',
      });
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ''}`}
        aria-expanded={open}
        className="kala-interactive relative w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--secondary)',
        }}
      >
        <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-medium font-mono-num flex items-center justify-center"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className="absolute right-0 mt-2 z-50 w-[320px] sm:w-[360px] rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  Pengingat &amp; Notifikasi
                </h2>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    className="kala-interactive h-8 px-2.5 rounded-lg text-xs cursor-pointer"
                    style={{ color: 'var(--primary)', backgroundColor: 'var(--raised)' }}
                  >
                    Tandai dibaca
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup panel notifikasi"
                  className="kala-interactive w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--muted)' }}
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {items.length === 0 ? (
              <div
                className="rounded-xl p-4 text-center text-xs"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--muted)' }}
              >
                Tidak ada pengingat mendesak hari ini.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {items.map((item) => {
                  const isUnread = !readIds.has(item.id);
                  const Icon =
                    item.kind === 'budget' ? Wallet : item.kind === 'agenda' ? Calendar : CheckSquare;
                  const dotColor =
                    item.severity === 'danger'
                      ? 'var(--danger)'
                      : item.severity === 'warning'
                        ? 'var(--warning)'
                        : 'var(--primary)';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(item.route);
                      }}
                      className="kala-interactive w-full text-left p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer"
                      style={{
                        backgroundColor: isUnread ? 'var(--raised)' : 'var(--surface)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                        style={{ backgroundColor: 'var(--surface)', color: dotColor }}
                      >
                        <Icon className="w-4 h-4" strokeWidth={1.5} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-medium truncate" style={{ color: 'var(--ink)' }}>
                            {item.title}
                          </p>
                          {isUnread && (
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                          )}
                        </div>
                        <p className="text-xs mt-0.5 leading-snug" style={{ color: 'var(--secondary)' }}>
                          {item.body}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Opt-in Web Push / Browser Reminder per PRD 6.11 */}
            <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="w-4 h-4 shrink-0" style={{ color: 'var(--muted)' }} strokeWidth={1.5} />
                <span className="text-xs truncate" style={{ color: 'var(--secondary)' }}>
                  {pushStatus === 'granted'
                    ? 'Notifikasi browser aktif'
                    : pushStatus === 'denied'
                      ? 'Izin notifikasi diblokir browser'
                      : 'Aktifkan pengingat browser'}
                </span>
              </div>
              {pushStatus === 'default' && (
                <button
                  type="button"
                  onClick={() => void handleEnableBrowserReminder()}
                  className="kala-interactive h-8 px-2.5 rounded-lg text-xs font-medium shrink-0 cursor-pointer"
                  style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
                >
                  Nyalakan
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
