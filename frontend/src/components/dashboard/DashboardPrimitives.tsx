import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, AlertCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CHART_PALETTE = {
  cobalt: '#0E63D8',
  vermilion: '#DC2626',
  emerald: '#16A34A',
  amber: '#D97706',
  slate: '#425466',
  // Semantic aliases kept for compatibility across inner pages
  navy: '#0A2540',
  sapphire: '#0E63D8',
  crimson: '#DC2626',
  rose: '#DC2626',
  terracotta: '#D97706',
  brass: '#0E63D8',
  burgundy: '#0A2540',
  plum: '#425466',
} as const;

export const CHART_SERIES = [
  CHART_PALETTE.navy,
  CHART_PALETTE.brass,
  CHART_PALETTE.emerald,
  CHART_PALETTE.vermilion,
  CHART_PALETTE.burgundy,
  CHART_PALETTE.slate,
] as const;

export const CHART_GRID_STROKE = 'rgba(94, 88, 78, 0.16)';

export const CHART_CURSOR_FILL = { fill: 'rgba(13, 43, 34, 0.05)' };

export const CHART_AXIS_TICK = {
  fill: '#5E584E',
  fontSize: 11,
  fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#101311',
  border: '1px solid #2A312C',
  borderRadius: '2px',
  color: '#F0ECE2',
  fontSize: '12px',
  fontFamily: '"Instrument Sans", system-ui, sans-serif',
  boxShadow: '0 10px 24px -8px rgba(13, 20, 16, 0.35)',
};

export const CHART_TOOLTIP_ITEM_STYLE = {
  color: '#F0ECE2',
  paddingTop: '2px',
  paddingBottom: '2px',
};

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: '#D4A85A',
  fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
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
    <div className="flex flex-col gap-4 border-b border-foreground/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 max-w-2xl space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>{eyebrow}</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[38px]">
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
      className="group flex min-w-0 items-center justify-between gap-3 bg-card px-4 py-4 transition-all duration-200 hover:bg-secondary/65"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-brass transition-colors group-hover:border-brass/50 group-hover:text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium text-foreground">{title}</p>
          <p className="truncate text-[12px] text-muted-foreground">{description}</p>
        </div>
      </div>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/55 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

export function QuickActionStrip({ items }: { items: QuickActionCardProps[] }) {
  return (
    <div className="grid divide-y divide-border overflow-hidden border-y border-border bg-card sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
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
  brass: 'text-brass-600 dark:text-brass-300',
  sapphire: 'text-primary',
  emerald: 'text-pine-600 dark:text-pine-300',
  terracotta: 'text-brass-600 dark:text-brass-300',
  burgundy: 'text-oxblood-600 dark:text-oxblood-300',
  warning: 'text-brass-600 dark:text-brass-300',
  danger: 'text-oxblood-600 dark:text-oxblood-300',
};

export function MetricTile({ label, value, icon: Icon, tone = 'default', hint }: MetricTileProps) {
  return (
    <div className="group flex min-w-0 flex-col justify-between gap-4 px-5 py-5 transition-colors duration-200 hover:bg-card/80">
      <div className="flex items-center justify-between gap-2">
        <span className="editorial-kicker truncate text-muted-foreground">{label}</span>
        <Icon className="h-3.5 w-3.5 shrink-0 text-brass/80 transition-transform duration-200 group-hover:scale-110" />
      </div>
      <div className="min-w-0 space-y-1.5">
        <p
          className={cn(
            'font-display text-[36px] font-medium leading-none tabular-nums tracking-[-0.03em]',
            TONE_VALUE_STYLES[tone]
          )}
        >
          {value}
        </p>
        {hint && <p className="truncate font-mono text-[11px] text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function MetricLedgerStrip({ items }: { items: MetricTileProps[] }) {
  return (
    <div className="grid divide-y divide-border border-b border-foreground/15 bg-transparent sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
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
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border pb-4 text-[12.5px]">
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
                ? 'text-pine-600 dark:text-pine-300'
                : item.tone === 'warning'
                ? 'text-brass-600 dark:text-brass-300'
                : item.tone === 'danger'
                ? 'text-oxblood-600 dark:text-oxblood-300'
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
        'flex min-w-0 flex-col rounded-xl border border-border bg-card shadow-soft transition-colors duration-150',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[19px] font-medium leading-snug tracking-[-0.015em] text-foreground">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{subtitle}</p>}
        </div>
        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-1 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-primary underline decoration-brass/60 underline-offset-4 transition-colors hover:decoration-brass"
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
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-sm border border-destructive/30 bg-card p-6 text-center sm:min-h-[340px]">
      <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-destructive/25 bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="font-display text-[22px] font-medium tracking-[-0.02em] text-foreground">
          Unable to load dashboard
        </h2>
        <p className="text-[13.5px] text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center gap-2 rounded-sm bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>Try again</span>
      </button>
    </div>
  );
}

export function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-[200px] items-center justify-center rounded-sm border border-dashed border-border bg-secondary/40 px-4 text-center font-mono text-[11.5px] text-muted-foreground">
      {text}
    </div>
  );
}
