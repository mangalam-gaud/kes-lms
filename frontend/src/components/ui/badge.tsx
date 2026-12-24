import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-primary/25 bg-primary-soft text-primary-soft-foreground',
        secondary: 'border-border bg-secondary text-muted-foreground',
        destructive: 'border-oxblood-500/30 bg-oxblood-500/10 text-oxblood-600 dark:border-oxblood-400/35 dark:bg-oxblood-400/15 dark:text-oxblood-300',
        outline: 'border-foreground/20 text-foreground bg-transparent',
        success: 'border-pine-600/30 bg-pine-600/10 text-pine-700 dark:border-pine-400/30 dark:bg-pine-400/15 dark:text-pine-300',
        warning: 'border-brass-500/35 bg-brass-500/12 text-brass-700 dark:border-brass-400/35 dark:bg-brass-400/15 dark:text-brass-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
