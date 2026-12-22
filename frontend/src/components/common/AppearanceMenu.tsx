import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { ACCENT_THEMES, useTheme, ThemeMode } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface AppearanceMenuProps {
  align?: 'left' | 'right';
  compact?: boolean;
  direction?: 'up' | 'down';
}

const MODES: ReadonlyArray<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
];

export default function AppearanceMenu({
  align = 'right',
  compact = false,
  direction = 'down',
}: AppearanceMenuProps) {
  const { theme, resolvedTheme, accent, setTheme, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const ActiveIcon = resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Appearance settings"
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-2 rounded-sm border border-border bg-card text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground whitespace-nowrap shrink-0',
          compact ? 'h-8 w-8 justify-center' : 'h-8 px-3 text-[12px] font-medium'
        )}
      >
        <ActiveIcon className="h-3.5 w-3.5" />
        {!compact && <span>Appearance</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Appearance preferences"
          className={cn(
            'absolute z-50 w-64 rounded-sm border border-foreground/15 bg-popover p-4 text-popover-foreground shadow-[0_18px_40px_-16px_rgba(13,20,16,0.35)]',
            align === 'right' ? 'right-0' : 'left-0',
            direction === 'up' ? 'bottom-10' : 'top-10'
          )}
        >
          <div className="space-y-4">
            <div>
              <p className="editorial-kicker mb-2 text-muted-foreground">Reading mode</p>
              <div className="grid grid-cols-3 gap-0.5 rounded-sm border border-border bg-secondary/70 p-0.5">
                {MODES.map(({ id, label, icon: Icon }) => {
                  const active = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id)}
                      className={cn(
                        'inline-flex items-center justify-center gap-1 rounded-[2px] px-2 py-1.5 text-[11.5px] font-medium transition-colors duration-150 whitespace-nowrap',
                        active
                          ? 'bg-card text-foreground border border-border/80'
                          : 'text-muted-foreground hover:text-foreground border border-transparent'
                      )}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="editorial-kicker mb-2 text-muted-foreground">Press ink</p>
              <div className="grid grid-cols-2 gap-1.5">
                {ACCENT_THEMES.map((item) => {
                  const active = accent === item.id;
                  const swatch = resolvedTheme === 'dark' ? item.swatchDark : item.swatchLight;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccent(item.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-sm border px-2.5 py-2 text-left text-[12px] font-medium transition-colors duration-150',
                        active
                          ? 'border-brass bg-primary-soft text-primary-soft-foreground'
                          : 'border-border bg-card text-foreground hover:bg-secondary/70'
                      )}
                    >
                      <span
                        className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: swatch }}
                      >
                        {active && (
                          <Check
                            className={cn(
                              'h-2.5 w-2.5',
                              resolvedTheme === 'dark' && item.id === 'ink'
                                ? 'text-[#101311]'
                                : 'text-[#F6F2EA]'
                            )}
                          />
                        )}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
