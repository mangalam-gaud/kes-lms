import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, AlertCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CHART_PALETTE = {
  brass: '#475569',      // Slate ink
  sapphire: '#1d4ed8',   // Oxford blue
  emerald: '#15803d',    // Forest green
  terracotta: '#b45309', // Deep amber
  burgundy: '#b0183a',   // Oxblood crimson
  plum: '#4338ca',       // Indigo
} as const;

export const CHART_SERIES = [
  CHART_PALETTE.sapphire,
  CHART_PALETTE.emerald,
  CHART_PALETTE.brass,
  CHART_PALETTE.terracotta,
  CHART_PALETTE.plum,
  CHART_PALETTE.burgundy,
] as const;

export const CHART_GRID_STROKE = 'rgba(148, 163, 184, 0.22)';

export const CHART_CURSOR_FILL = { fill: 'rgba(29, 78, 216, 0.06)' };

export const CHART_AXIS_TICK = {
  fill: '#64748b',
  fontSize: 11,
  fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
};

export const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#f8fafc',
  fontSize: '12px',
  boxShadow: '0 10px 25px rgba(15, 23, 42, 0.22)',
};

export const CHART_TOOLTIP_ITEM_STYLE = {
  color: '#e2e8f0',
  paddingTop: '2px',
  paddingBottom: '2px',
};

export const CHART_TOOLTIP_LABEL_STYLE = {
  color: '#93c5fd',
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
    <div className="h-hero-surface relative overflow-hidden rounded-xl border border-border bg-card p-5 sm:p-8">
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-5">
        <div className="min-w-0 max-w-2xl space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-foreground sm:text-[32px] sm:leading-[1.15]">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
        {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
      </div>
    </div>
  );
}

interface QuickActionCardProps {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
}

export function QuickActionCard({ title, description, to, icon: Icon }: QuickActionCardProps) {
  return (
    <Link
      to={to}
      className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors duration-150 hover:border-primary/40 hover:bg-secondary/50 sm:gap-4 sm:p-4"
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{title}</p>
          <p className="truncate text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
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
  | 'danger';

interface MetricTileProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: MetricTone;
  hint?: string;
}

const TONE_ICON_STYLES: Record<MetricTone, string> = {
  default: 'bg-secondary text-muted-foreground',
  brass: 'bg-slate-500/10 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300',
  sapphire: 'bg-[#1d4ed8]/10 text-[#1d4ed8] dark:bg-[#60a5fa]/15 dark:text-[#93c5fd]',
  emerald: 'bg-[#15803d]/10 text-[#15803d] dark:bg-[#4ade80]/15 dark:text-[#4ade80]',
  terracotta: 'bg-[#b45309]/10 text-[#b45309] dark:bg-[#fbbf24]/15 dark:text-[#fbbf24]',
  burgundy: 'bg-[#b0183a]/10 text-[#9f1239] dark:bg-[#fb7185]/15 dark:text-[#fda4af]',
  warning: 'bg-[#b45309]/10 text-[#b45309] dark:bg-[#fbbf24]/15 dark:text-[#fbbf24]',
  danger: 'bg-[#b0183a]/10 text-[#9f1239] dark:bg-[#fb7185]/15 dark:text-[#fda4af]',
};

const TONE_VALUE_STYLES: Record<MetricTone, string> = {
  default: 'text-foreground',
  brass: 'text-slate-800 dark:text-slate-200',
  sapphire: 'text-[#1d4ed8] dark:text-[#93c5fd]',
  emerald: 'text-[#15803d] dark:text-[#4ade80]',
  terracotta: 'text-[#b45309] dark:text-[#fbbf24]',
  burgundy: 'text-[#9f1239] dark:text-[#fda4af]',
  warning: 'text-[#b45309] dark:text-[#fbbf24]',
  danger: 'text-[#9f1239] dark:text-[#fda4af]',
};

export function MetricTile({ label, value, icon: Icon, tone = 'default', hint }: MetricTileProps) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 sm:gap-4 sm:p-5">
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            TONE_ICON_STYLES[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            'break-words font-display text-lg font-semibold tabular-nums tracking-tight min-[400px]:text-xl sm:text-2xl',
            TONE_VALUE_STYLES[tone]
          )}
        >
          {value}
        </p>
        {hint && <p className="text-[11px] leading-snug text-muted-foreground sm:text-xs">{hint}</p>}
      </div>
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
        'flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:gap-4 sm:px-6 sm:py-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[15px] font-semibold leading-snug text-foreground">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-primary transition-colors hover:opacity-80"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>
      <div className="min-w-0 flex-1 p-4 sm:p-6">{children}</div>
    </section>
  );
}

interface DashboardErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function DashboardErrorState({ message, onRetry }: DashboardErrorStateProps) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-xl border border-destructive/30 bg-card p-5 text-center sm:min-h-[360px] sm:p-8">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="font-serif text-xl font-medium text-foreground">
          Unable to load dashboard
        </h2>
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
      >
        <RefreshCw className="h-4 w-4" />
        <span>Try again</span>
      </button>
    </div>
  );
}

export function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-background/50 px-4 text-center text-xs text-muted-foreground">
      {text}
    </div>
  );
}
