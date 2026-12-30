import { KalMascot } from './KalMascot';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({ title, description, actionLabel, onAction, compact = false }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-2xl border border-dashed ${
        compact ? 'px-4 py-6 gap-2' : 'px-6 py-10 gap-3'
      }`}
      style={{
        backgroundColor: 'var(--raised)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center border"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <KalMascot size={30} />
      </div>
      <div className="space-y-1 max-w-xs">
        <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
          {title}
        </p>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
          {description}
        </p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="kala-interactive mt-1 min-h-11 px-4 rounded-xl text-xs font-medium cursor-pointer"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
