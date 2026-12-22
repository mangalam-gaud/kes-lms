import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
}

const SIZE_MAP = {
  sm: { icon: 'h-7 w-7', title: 'text-[16px]', sub: 'text-[10px]' },
  md: { icon: 'h-8 w-8', title: 'text-[18px]', sub: 'text-[10px]' },
  lg: { icon: 'h-9 w-9', title: 'text-[21px]', sub: 'text-[10.5px]' },
  xl: { icon: 'h-12 w-12', title: 'text-[26px]', sub: 'text-[11px]' },
} as const;

/**
 * K.E.S. Shroff College — Architectural Arch & "K" Monogram Crest.
 * Heritage library portal arch in Deep Botanical Pine with an Antique Brass hairline,
 * keystone diamond, and sharp square-terminal "K" monogram.
 */
export function BrandLogoMark({
  className,
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const isLight = variant === 'light';
  const archFill = isLight ? '#F6F2EA' : '#0D2B22';
  const frameStroke = isLight ? '#B08035' : '#C69749';
  const monogramStroke = isLight ? '#0D2B22' : '#F6F2EA';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path
        d="M12 58V28C12 15.85 20.95 6 32 6C43.05 6 52 15.85 52 28V58H12Z"
        fill={archFill}
      />
      <path
        d="M16 54V28.5C16 18.28 23.16 10 32 10C40.84 10 48 18.28 48 28.5V54H16Z"
        stroke={frameStroke}
        strokeWidth="1.5"
      />
      <path d="M32 14L33.8 18L32 22L30.2 18L32 14Z" fill={frameStroke} />
      <path
        d="M25 27V47M25 37.5L39.5 27M31.2 33L40 47"
        stroke={monogramStroke}
        strokeWidth="3.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <line x1="20" y1="49.5" x2="44" y2="49.5" stroke={frameStroke} strokeWidth="1.4" />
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
              'font-display font-medium tracking-[-0.025em]',
              isLight ? 'text-[#F6F2EA]' : isDark ? 'text-[#171614]' : 'text-foreground',
              s.title
            )}
          >
            KES <em className="italic font-normal">Shroff</em>
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-0.5 font-mono uppercase tracking-[0.14em]',
                isLight ? 'text-[#F6F2EA]/65' : isDark ? 'text-[#5E584E]' : 'text-muted-foreground',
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
