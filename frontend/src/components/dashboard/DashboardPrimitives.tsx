import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, AlertCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CHART_PALETTE = {
  cobalt: '#18181B',
  vermilion: '#E11D48',
  emerald: '#0F766E',
  amber: '#D97706',
  slate: '#71717A',
  // Semantic aliases kept for compatibility across inner pages
  navy: '#18181B',
  sapphire: '#3F3F46',
  crimson: '#E11D48',
  rose: '#E11D48',
  terracotta: '#D97706',
  brass: '#0F766E',
  burgundy: '#BE123C',
  plum: '#52525B',
} as const;

export const CHART_SERIES = [
  CHART_PALETTE.cobalt,
  CHART_PALETTE.emerald,
  CHART_PALETTE.amber,
  CHART_PALETTE.slate,
  CHART_PALETTE.vermilion,
  CHART_PALETTE.sapphire,
] as const;

export const CHART_GRID_STROKE = 'rgba(113, 113, 122, 0.16)';

export const CHART_CURSOR_FILL = { fill: 'rgba(24, 24, 27, 0.04)' };

export const CHART_AXIS_TICK = {
  fill: '#71717A',
  fontSize: 11,
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#09090B',
  border: '1px solid #27272A',
  borderRadius: '10px',
  color: '#FAFAFA',
  fontSize: '12px',
  fontFamily: '"DM Sans", system-ui, sans-serif',
  boxShadow: '0 14px 32px -12px rgba(9, 9, 11, 0.45)',
};

export const CHART_TOOLTIP_ITEM_STYLE = {
  color: '#FAFAFA',
  paddingTop: '2px',
  paddingBottom: '2px',
};

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: '#2DD4BF',
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: '11px',
  fontWeight: 500,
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
    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-2xl space-y-1.5">
        <p className="text-[12.5px] font-medium text-brass">
          {eyebrow}
        </p>
        <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[32px]">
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
      className="group flex min-w-0 items-center justify-between gap-3 bg-card px-4 py-3.5 transition-colors hover:bg-secondary/70"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold text-foreground">{title}</p>
          <p className="truncate text-[12px] text-muted-foreground">{description}</p>
        </div>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

export function QuickActionStrip({ items }: { items: QuickActionCardProps[] }) {
  return (
    <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-soft sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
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
  brass: 'text-amber-600 dark:text-amber-400',
  sapphire: 'text-primary',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  terracotta: 'text-amber-600 dark:text-amber-400',
  burgundy: 'text-rose-600 dark:text-rose-400',
  warning: 'text-amber-600 dark:text-amber-400',
  danger: 'text-destructive',
};

export function MetricTile({ label, value, icon: Icon, tone = 'default', hint }: MetricTileProps) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-4 px-5 py-5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[12px] font-medium text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground/70" />
      </div>
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            'font-display text-[30px] font-bold leading-none tabular-nums tracking-[-0.03em]',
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
    <div className="grid divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-soft sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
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
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border pb-4 text-[13px]">
      {items.map((item, idx) => (
        <div key={item.label} className="flex items-center gap-2">
          {idx > 0 && (
            <span className="mr-3 hidden h-3.5 w-px bg-border sm:inline-block" aria-hidden="true" />
          )}
          <span className="text-muted-foreground">{item.label}</span>
          <span
            className={cn(
              'font-mono font-semibold tabular-nums',
              item.tone === 'emerald'
                ? 'text-emerald-600 dark:text-emerald-400'
                : item.tone === 'warning'
                ? 'text-amber-600 dark:text-amber-400'
                : item.tone === 'danger'
                ? 'text-destructive'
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
        'flex min-w-0 flex-col rounded-xl border border-border bg-card shadow-soft',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[16px] font-semibold leading-snug tracking-[-0.02em] text-foreground">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>}
        </div>
        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-[12.5px] font-medium text-primary transition-colors hover:bg-primary-soft"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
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
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-xl border border-destructive/25 bg-card p-6 text-center shadow-soft sm:min-h-[340px]">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-foreground">
          Unable to load dashboard
        </h2>
        <p className="text-[13.5px] text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>Try again</span>
      </button>
    </div>
  );
}

export function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/50 px-4 text-center text-[13px] text-muted-foreground">
      {text}
    </div>
  );
}
