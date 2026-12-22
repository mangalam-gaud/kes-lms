import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export type AccentTheme = 'pine' | 'oxblood' | 'brass' | 'ink';

export const ACCENT_THEMES: ReadonlyArray<{
  id: AccentTheme;
  label: string;
  swatchLight: string;
  swatchDark: string;
}> = [
  { id: 'pine', label: 'Library Pine', swatchLight: '#0D2B22', swatchDark: '#D4A85A' },
  { id: 'oxblood', label: 'Press Oxblood', swatchLight: '#6A1B29', swatchDark: '#E57A6B' },
  { id: 'brass', label: 'Antique Brass', swatchLight: '#8B6022', swatchDark: '#E0B866' },
  { id: 'ink', label: 'Archival Ink', swatchLight: '#1E1C19', swatchDark: '#F0ECE2' },
];

const VALID_ACCENTS: ReadonlySet<string> = new Set(ACCENT_THEMES.map((item) => item.id));

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  accent: AccentTheme;
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = localStorage.getItem('kes-mode');
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'light';
}

function getInitialAccent(): AccentTheme {
  if (typeof window === 'undefined') return 'pine';
  const stored = localStorage.getItem('kes-brand-accent');
  if (stored && VALID_ACCENTS.has(stored)) {
    return stored as AccentTheme;
  }
  return 'pine';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [accent, setAccentState] = useState<AccentTheme>(getInitialAccent);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedTheme);
    localStorage.setItem('kes-mode', theme);
    localStorage.setItem('theme', resolvedTheme);
  }, [theme, resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-accent', accent);
    localStorage.setItem('kes-brand-accent', accent);
  }, [accent]);

  const setTheme = (next: ThemeMode) => setThemeState(next);
  const setAccent = (next: AccentTheme) => setAccentState(next);
  const toggleTheme = () => {
    setThemeState((prev) => {
      const current = prev === 'system' ? systemTheme : prev;
      return current === 'light' ? 'dark' : 'light';
    });
  };

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, accent, setTheme, setAccent, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
