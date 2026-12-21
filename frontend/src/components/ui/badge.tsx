import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-primary-soft text-primary-soft-foreground',
        secondary: 'border-border bg-secondary text-secondary-foreground',
        destructive: 'border-[#b0183a]/30 bg-[#b0183a]/10 text-[#9f1239] dark:text-[#fda4af]',
        outline: 'border-border text-foreground',
        success: 'border-[#15803d]/30 bg-[#15803d]/10 text-[#15803d] dark:text-[#4ade80]',
        warning: 'border-[#b45309]/30 bg-[#b45309]/10 text-[#b45309] dark:text-[#fbbf24]',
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
