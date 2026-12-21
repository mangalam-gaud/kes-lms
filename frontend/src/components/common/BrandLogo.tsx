import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
}

const SIZE_MAP = {
  sm: { icon: 'h-8 w-8', text: 'text-[17px]', lms: 'text-[10px]', sub: 'text-[10px]' },
  md: { icon: 'h-9 w-9', text: 'text-[19px]', lms: 'text-[11px]', sub: 'text-[11px]' },
  lg: { icon: 'h-11 w-11', text: 'text-[22px]', lms: 'text-xs', sub: 'text-xs' },
  xl: { icon: 'h-14 w-14', text: 'text-[26px]', lms: 'text-xs', sub: 'text-xs' },
} as const;

export function BrandLogoMark({
  className,
  variant = 'navy',
}: {
  className?: string;
  variant?: 'navy' | 'ivory';
}) {
  const isIvory = variant === 'ivory';
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect
        width="64"
        height="64"
        rx="14"
        fill={isIvory ? '#FAF9F6' : '#0E1F3D'}
      />
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="11"
        stroke={isIvory ? '#B88D35' : '#C9A24B'}
        strokeOpacity={isIvory ? '0.55' : '0.42'}
        strokeWidth="1.25"
      />
      {/* Rising scholarship beacon star */}
      <path
        d="M32 10L34.3 16.2L40.5 18.5L34.3 20.8L32 27L29.7 20.8L23.5 18.5L29.7 16.2L32 10Z"
        fill={isIvory ? '#B88D35' : '#D4AF5A'}
      />
      {/* Open book left page */}
      <path
        d="M30.5 32.5C25.5 28.8 18.8 28.2 13 30.2V45.8C18.8 43.9 25.5 44.5 30.5 48.2V32.5Z"
        fill={isIvory ? '#0E1F3D' : '#FFFFFF'}
      />
      {/* Open book right page */}
      <path
        d="M33.5 32.5C38.5 28.8 45.2 28.2 51 30.2V45.8C45.2 43.9 38.5 44.5 33.5 48.2V32.5Z"
        fill={isIvory ? '#243B63' : '#DCE4F0'}
      />
      {/* Scholar gold spine underline */}
      <path
        d="M13 49.4C19.2 47.4 26 48 32 52C38 48 44.8 47.4 51 49.4"
        stroke={isIvory ? '#B88D35' : '#C9A24B'}
        strokeWidth="2"
        strokeLinecap="round"
      />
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
        variant={isLight ? 'ivory' : 'navy'}
        className={cn(s.icon, 'shadow-sm ring-1 ring-black/5')}
      />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="inline-flex items-baseline gap-1.5">
            <span
              className={cn(
                'font-serif font-semibold tracking-[-0.02em]',
                isLight ? 'text-white' : isDark ? 'text-[#0E1F3D]' : 'text-foreground',
                s.text
              )}
            >
              KES
            </span>
            <span
              className={cn(
                'font-sans font-semibold tracking-[0.16em] uppercase',
                isLight ? 'text-[#E5C97B]' : isDark ? 'text-[#9A7426]' : 'text-[#9A7426] dark:text-[#D4AF5A]',
                s.lms
              )}
            >
              LMS
            </span>
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-0.5 font-normal tracking-normal',
                isLight ? 'text-white/70' : isDark ? 'text-[#5E6573]' : 'text-muted-foreground',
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
