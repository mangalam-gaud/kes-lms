import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-primary/20 bg-primary-soft text-primary-soft-foreground',
        secondary: 'border-border bg-secondary text-muted-foreground',
        destructive: 'border-oxblood-500/25 bg-oxblood-500/10 text-oxblood-700 dark:border-oxblood-400/30 dark:bg-oxblood-400/15 dark:text-oxblood-300',
        outline: 'border-border text-foreground',
        success: 'border-pine-600/25 bg-pine-600/10 text-pine-700 dark:border-pine-400/30 dark:bg-pine-400/15 dark:text-pine-300',
        warning: 'border-brass-500/25 bg-brass-500/15 text-brass-600 dark:border-brass-400/30 dark:bg-brass-400/15 dark:text-brass-300',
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
