import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
}

const SIZE_MAP = {
  sm: { icon: 'h-7 w-7', title: 'text-[15.5px]', sub: 'text-[11px]' },
  md: { icon: 'h-7 w-7', title: 'text-[16.5px]', sub: 'text-[11.5px]' },
  lg: { icon: 'h-8 w-8', title: 'text-[19px]', sub: 'text-xs' },
  xl: { icon: 'h-10 w-10', title: 'text-[23px]', sub: 'text-xs' },
} as const;

/**
 * K.E.S. Shroff College Open Folio Crest.
 * Twin architectural book leaves inside a Prussian Cobalt badge with a Vermilion bookmark accent.
 */
export function BrandLogoMark({
  className,
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const isLight = variant === 'light';
  const badgeFill = isLight ? '#FFFFFF' : '#1B3B6F';
  const pageFill = isLight ? '#1B3B6F' : '#FFFFFF';
  const ribbonFill = '#C84B31';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect width="64" height="64" rx="14" fill={badgeFill} />
      {/* Left open folio leaf */}
      <polygon points="15,19 30.5,23 30.5,46 15,42" fill={pageFill} />
      {/* Right open folio leaf */}
      <polygon points="33.5,23 49,19 49,42 33.5,46" fill={pageFill} />
      {/* Vermilion bookmark ribbon extending from the right leaf */}
      <polygon points="40.5,14 45.5,14 45.5,25 43,23 40.5,25" fill={ribbonFill} />
    </svg>
  );
}

export default function BrandLogo({
  size = 'md',
  showWordmark = true,
  subtitle,
  className,
  tone = 'auto',
}: BrandLogoProps) {
  const s = SIZE_MAP[size];
  const isLight = tone === 'light';
  const isDark = tone === 'dark';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none whitespace-nowrap', className)}>
      <BrandLogoMark variant={isLight ? 'light' : 'dark'} className={s.icon} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display font-semibold tracking-[-0.025em]',
              isLight ? 'text-white' : isDark ? 'text-[#141820]' : 'text-foreground',
              s.title
            )}
          >
            KES Shroff
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-0.5 font-sans font-normal',
                isLight ? 'text-white/65' : isDark ? 'text-[#5A6270]' : 'text-muted-foreground',
                s.sub
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
