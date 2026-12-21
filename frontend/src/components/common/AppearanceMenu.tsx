import { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Palette, Check } from 'lucide-react';
import { ACCENT_THEMES, useTheme, ThemeMode } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface AppearanceMenuProps {
  align?: 'left' | 'right';
  compact?: boolean;
  direction?: 'up' | 'down';
}

const MODES: ReadonlyArray<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'system', label: 'System', icon: Monitor },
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

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Appearance settings"
        aria-expanded={open}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/70 text-foreground transition-colors duration-150 hover:bg-secondary whitespace-nowrap shrink-0',
          compact ? 'h-9 w-9 justify-center' : 'h-9 px-3 text-sm font-medium'
        )}
      >
        <Palette className="h-4 w-4 text-muted-foreground" />
        {!compact && <span>Theme</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Appearance preferences"
          className={cn(
            'absolute z-50 w-64 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl',
            align === 'right' ? 'right-0' : 'left-0',
            direction === 'up' ? 'bottom-11' : 'top-11'
          )}
        >
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Display mode</p>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-background/60 border border-border p-1">
                {MODES.map(({ id, label, icon: Icon }) => {
                  const active = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTheme(id)}
                      className={cn(
                        'inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap',
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border pt-3">
              <p className="mb-2.5 text-xs font-medium text-muted-foreground">Brand accent</p>
              <div className="grid grid-cols-2 gap-2">
                {ACCENT_THEMES.map((item) => {
                  const active = accent === item.id;
                  const swatch = resolvedTheme === 'dark' ? item.swatchDark : item.swatchLight;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccent(item.id)}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150',
                        active
                          ? 'border-primary bg-primary-soft text-primary-soft-foreground'
                          : 'border-border bg-card text-foreground hover:bg-secondary'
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
                                ? 'text-[#0f172a]'
                                : 'text-white'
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
