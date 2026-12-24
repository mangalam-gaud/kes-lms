import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface AppearanceMenuProps {
  align?: 'left' | 'right';
  compact?: boolean;
  direction?: 'up' | 'down';
}

export default function AppearanceMenu({ compact = false }: AppearanceMenuProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const handleToggle = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const Icon = isDark ? Sun : Moon;
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-border bg-card text-muted-foreground transition-colors duration-150 hover:text-foreground whitespace-nowrap shrink-0',
        compact ? 'h-9 w-9 justify-center' : 'h-9 px-3.5 text-[13px] font-medium'
      )}
    >
      <Icon className="h-4 w-4" />
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
