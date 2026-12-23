import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
}

const SIZE_MAP = {
  sm: { icon: 'h-7 w-7', title: 'text-[15px]', sub: 'text-[10px]' },
  md: { icon: 'h-8 w-8', title: 'text-[16px]', sub: 'text-[10px]' },
  lg: { icon: 'h-9 w-9', title: 'text-[18px]', sub: 'text-[10.5px]' },
  xl: { icon: 'h-11 w-11', title: 'text-[22px]', sub: 'text-[11px]' },
} as const;

/**
 * K.E.S. Shroff College — Architectural Obsidian "K" Monogram.
 */
export function BrandLogoMark({
  className,
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const isLight = variant === 'light';
  const tileFill = isLight ? '#FAFAFA' : '#09090B';
  const monogramStroke = isLight ? '#09090B' : '#FAFAFA';
  const accentDot = isLight ? '#0F766E' : '#2DD4BF';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect x="4" y="4" width="56" height="56" rx="15" fill={tileFill} />
      <path
        d="M22 19V45M22 33.5L40 19M29.2 27.5L41.5 45"
        stroke={monogramStroke}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="44.5" cy="19.5" r="3" fill={accentDot} />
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
      <BrandLogoMark
        variant={isLight ? 'light' : 'dark'}
        className={cn(s.icon, !isLight && !isDark && 'dark:invert')}
      />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-display font-semibold tracking-[-0.03em]',
              isLight ? 'text-white' : isDark ? 'text-zinc-950' : 'text-foreground',
              s.title
            )}
          >
            KES Shroff
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-0.5 font-sans font-normal tracking-[0.005em]',
                isLight ? 'text-white/70' : isDark ? 'text-zinc-500' : 'text-muted-foreground',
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
