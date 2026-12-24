import { useId } from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
}

const SIZE_MAP = {
  sm: { box: 'h-6 w-6', title: 'text-[14.5px]', sub: 'text-[10.5px]' },
  md: { box: 'h-7 w-7', title: 'text-[16px]', sub: 'text-[11px]' },
  lg: { box: 'h-8 w-8', title: 'text-[18.5px]', sub: 'text-[11.5px]' },
  xl: { box: 'h-10 w-10', title: 'text-[22px]', sub: 'text-[12px]' },
} as const;

export function BrandLogoMark({
  className,
  variant = 'dark',
}: {
  className?: string;
  variant?: 'dark' | 'light';
}) {
  const uid = useId().replace(/:/g, '');
  const isLight = variant === 'light';
  const bgId = `kes-bg-${uid}`;
  const glowId = `kes-glow-${uid}`;
  const spineId = `kes-spine-${uid}`;
  const wingBlueId = `kes-blue-${uid}`;
  const wingMainId = `kes-main-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#D7F4B2' : '#054028'} />
          <stop offset="100%" stopColor={isLight ? '#BFE88E' : '#022114'} />
        </linearGradient>
        <radialGradient
          id={glowId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(38 24) rotate(90) scale(24)"
        >
          <stop offset="0%" stopColor={isLight ? '#032E1C' : '#D7F4B2'} stopOpacity={isLight ? '0.08' : '0.22'} />
          <stop offset="100%" stopColor={isLight ? '#032E1C' : '#D7F4B2'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={spineId} x1="16.5" y1="14" x2="24.5" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#032E1C' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isLight ? '#0A472D' : '#E5F2EA'} />
        </linearGradient>
        <linearGradient id={wingBlueId} x1="27.2" y1="34.4" x2="47.6" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#16AC76" />
          <stop offset="100%" stopColor={isLight ? '#032E1C' : '#D7F4B2'} />
        </linearGradient>
        <linearGradient id={wingMainId} x1="29.4" y1="30.8" x2="48" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#032E1C' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isLight ? '#0F5236' : '#E5F2EA'} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <rect width="64" height="64" rx="16" fill={`url(#${glowId})`} />
      <rect
        x="0.6"
        y="0.6"
        width="62.8"
        height="62.8"
        rx="15.4"
        stroke={isLight ? '#032E1C' : '#D7F4B2'}
        strokeOpacity={isLight ? '0.16' : '0.20'}
        strokeWidth="1.2"
      />
      <rect
        x="5.5"
        y="5.5"
        width="53"
        height="53"
        rx="11.5"
        stroke={isLight ? '#032E1C' : '#D7F4B2'}
        strokeOpacity={isLight ? '0.12' : '0.12'}
        strokeWidth="0.9"
      />
      <rect x="22" y="14.5" width="20" height="2.8" rx="1.4" fill={`url(#${wingBlueId})`} />
      {/* K */}
      <rect x="11.5" y="22.5" width="3.4" height="19" rx="0.8" fill={`url(#${spineId})`} />
      <path d="M13.6 31.6L21.4 22.5H25.4L17.5 32L13.6 31.6Z" fill={`url(#${spineId})`} />
      <path d="M14.5 32.2L18.2 30.2L25.6 41.5H21.5L14.5 32.2Z" fill={`url(#${spineId})`} />
      {/* E */}
      <rect x="27.4" y="22.5" width="3.3" height="19" rx="0.8" fill={isLight ? '#032E1C' : '#D7F4B2'} />
      <rect x="27.4" y="22.5" width="10.4" height="3.2" rx="0.8" fill={isLight ? '#032E1C' : '#D7F4B2'} />
      <rect x="27.4" y="30.4" width="8.8" height="3.1" rx="0.8" fill={isLight ? '#032E1C' : '#D7F4B2'} />
      <rect x="27.4" y="38.3" width="10.4" height="3.2" rx="0.8" fill={isLight ? '#032E1C' : '#D7F4B2'} />
      {/* S */}
      <path
        d="M51 25C48.5 23 41.2 23.2 41.4 27.4C41.6 31.8 51.6 31.4 51.6 36.4C51.6 40.8 44 41.2 41 39"
        stroke={`url(#${wingMainId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="16"
        y="47.2"
        width="32"
        height="1.8"
        rx="0.9"
        fill={isLight ? '#032E1C' : '#D7F4B2'}
        fillOpacity="0.55"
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
      <BrandLogoMark variant={isLight ? 'light' : 'dark'} className={s.box} />
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              'font-sans font-semibold tracking-[-0.025em]',
              isLight ? 'text-white' : isDark ? 'text-[#14201A]' : 'text-foreground',
              s.title
            )}
          >
            K.E.S. Shroff
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-0.5 font-sans font-medium',
                isLight ? 'text-white/70' : isDark ? 'text-[#53615A]' : 'text-muted-foreground',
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
