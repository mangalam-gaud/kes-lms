/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Bricolage Grotesque"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', '"SF Mono"', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        /* Prussian Cobalt + Vermilion + Academic mineral tokens */
        brand: {
          50: '#eef3fb',
          100: '#dae4f5',
          200: '#b7cceb',
          300: '#88aae0',
          400: '#5c8df0',
          500: '#2d5fb3',
          600: '#1b3b6f',
          700: '#16305b',
          800: '#122749',
          900: '#0e1e38',
          950: '#081224',
        },
        pine: {
          50: '#eff8f3',
          100: '#d7efe2',
          200: '#b1dec7',
          300: '#5fc497',
          400: '#34a876',
          500: '#198759',
          600: '#146d48',
          700: '#11583b',
          800: '#0f4630',
        },
        brass: {
          300: '#fcd34d',
          400: '#f59e0b',
          500: '#c77c08',
          600: '#a15e04',
        },
        oxblood: {
          300: '#fca59b',
          400: '#f27463',
          500: '#c84b31',
          600: '#ab3b24',
          700: '#8c2f1c',
        },
        harbour: {
          300: '#8fb4f3',
          400: '#5c8df0',
          500: '#2557b8',
          600: '#1b3b6f',
          700: '#142d57',
        },
        surface: {
          0: '#0e1117',
          950: '#141820',
          900: '#1a202c',
          800: '#242b38',
          700: '#343c4c',
          600: '#525b6c',
          500: '#6e7787',
          400: '#98a0ad',
          300: '#c8ccd2',
          200: '#e4e5df',
          100: '#f2f3ef',
          50: '#fafaf8',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
