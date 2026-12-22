import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, AlertCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CHART_PALETTE = {
  cobalt: '#1b3b6f',
  vermilion: '#c84b31',
  emerald: '#146d48',
  amber: '#c77c08',
  slate: '#64748b',
  // Semantic aliases kept for compatibility across inner pages
  navy: '#1b3b6f',
  sapphire: '#2e5ba8',
  crimson: '#c84b31',
  rose: '#c84b31',
  terracotta: '#c84b31',
  brass: '#c77c08',
  burgundy: '#9e2a3b',
  plum: '#475569',
} as const;

export const CHART_SERIES = [
  CHART_PALETTE.cobalt,
  CHART_PALETTE.vermilion,
  CHART_PALETTE.emerald,
  CHART_PALETTE.amber,
  CHART_PALETTE.sapphire,
  CHART_PALETTE.slate,
] as const;

export const CHART_GRID_STROKE = 'rgba(100, 116, 139, 0.14)';

export const CHART_CURSOR_FILL = { fill: 'rgba(27, 59, 111, 0.05)' };

export const CHART_AXIS_TICK = {
  fill: '#5b6372',
  fontSize: 11,
  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#141820',
  border: '1px solid #262d3b',
  borderRadius: '6px',
  color: '#edf0f5',
  fontSize: '12px',
  fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  boxShadow: '0 8px 20px -4px rgba(14, 17, 23, 0.25)',
};

export const CHART_TOOLTIP_ITEM_STYLE = {
  color: '#edf0f5',
  paddingTop: '2px',
  paddingBottom: '2px',
};

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: '#93b4f5',
  fontWeight: 600,
  marginBottom: '4px',
};

interface DashboardHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export function DashboardHero({ eyebrow, title, description, action }: DashboardHeroProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-2xl space-y-1">
        <p className="text-[13px] font-medium text-primary">{eyebrow}</p>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[30px] sm:leading-[1.15]">
          {title}
        </h1>
        <p className="text-[14px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
    </div>
  );
}

export interface QuickActionCardProps {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
}

export function QuickActionCard({ title, description, to, icon: Icon }: QuickActionCardProps) {
  return (
    <Link
      to={to}
      className="group flex min-w-0 items-center justify-between gap-3 bg-card px-4 py-3.5 transition-colors hover:bg-secondary/60"
    >
      <div className="flex min-w-0 items-center gap-3">
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium text-foreground">{title}</p>
          <p className="truncate text-[12px] text-muted-foreground">{description}</p>
        </div>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
}

export function QuickActionStrip({ items }: { items: QuickActionCardProps[] }) {
  return (
    <div className="grid divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
      {items.map((item, idx) => (
        <div
          key={item.to}
          className={cn(
            idx % 2 === 1 && 'sm:border-l sm:border-border lg:border-l-0',
            idx >= 2 && 'sm:border-t sm:border-border lg:border-t-0'
          )}
        >
          <QuickActionCard {...item} />
        </div>
      ))}
    </div>
  );
}

export type MetricTone =
  | 'default'
  | 'brass'
  | 'sapphire'
  | 'emerald'
  | 'terracotta'
  | 'burgundy'
  | 'warning'
  | 'danger'
  | 'crimson';

export interface MetricTileProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: MetricTone;
  hint?: string;
}

const TONE_VALUE_STYLES: Record<MetricTone, string> = {
  default: 'text-foreground',
  crimson: 'text-primary',
  brass: 'text-amber-700 dark:text-amber-400',
  sapphire: 'text-primary',
  emerald: 'text-emerald-700 dark:text-emerald-400',
  terracotta: 'text-amber-700 dark:text-amber-400',
  burgundy: 'text-rose-700 dark:text-rose-400',
  warning: 'text-amber-700 dark:text-amber-400',
  danger: 'text-rose-700 dark:text-rose-400',
};

export function MetricTile({ label, value, icon: Icon, tone = 'default', hint }: MetricTileProps) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3.5 bg-card px-5 py-4.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[13px] font-medium text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground/65" />
      </div>
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            'font-display text-[30px] font-semibold leading-none tabular-nums tracking-[-0.03em]',
            TONE_VALUE_STYLES[tone]
          )}
        >
          {value}
        </p>
        {hint && <p className="truncate text-[12px] text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function MetricLedgerStrip({ items }: { items: MetricTileProps[] }) {
  return (
    <div className="grid divide-y divide-border overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={cn(
            idx % 2 === 1 && 'sm:border-l sm:border-border lg:border-l-0',
            idx >= 2 && 'sm:border-t sm:border-border lg:border-t-0'
          )}
        >
          <MetricTile {...item} />
        </div>
      ))}
    </div>
  );
}

export interface SecondaryStatItem {
  label: string;
  value: string | number;
  tone?: 'default' | 'emerald' | 'warning' | 'danger';
}

export function SecondaryStatStrip({ items }: { items: SecondaryStatItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-4 text-[13px]">
      {items.map((item, idx) => (
        <div key={item.label} className="flex items-center gap-2">
          {idx > 0 && (
            <span className="mr-3 hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
          )}
          <span className="text-muted-foreground">{item.label}</span>
          <span
            className={cn(
              'font-mono font-medium tabular-nums',
              item.tone === 'emerald'
                ? 'text-emerald-700 dark:text-emerald-400'
                : item.tone === 'warning'
                ? 'text-amber-700 dark:text-amber-400'
                : item.tone === 'danger'
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-foreground'
            )}
          >
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

interface PanelCardProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  children: ReactNode;
  className?: string;
}

export function PanelCard({
  title,
  subtitle,
  actionLabel,
  actionTo,
  children,
  className,
}: PanelCardProps) {
  return (
    <section
      className={cn(
        'flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-foreground">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>}
        </div>
        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-1.5 py-1 text-[12.5px] font-medium text-primary underline-offset-4 transition-colors hover:underline"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      <div className="min-w-0 flex-1 p-5">{children}</div>
    </section>
  );
}

interface DashboardErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function DashboardErrorState({ message, onRetry }: DashboardErrorStateProps) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-lg border border-destructive/25 bg-card p-6 text-center sm:min-h-[340px]">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-destructive/20 bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
          Unable to load dashboard
        </h2>
        <p className="text-[13.5px] text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>Try again</span>
      </button>
    </div>
  );
}

export function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-[200px] items-center justify-center rounded-md border border-dashed border-border bg-secondary/30 px-4 text-center text-[12.5px] text-muted-foreground">
      {text}
    </div>
  );
}
