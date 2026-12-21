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
        serif: ['"Fraunces"', 'Georgia', 'ui-serif', 'serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', '"SF Mono"', 'Menlo', 'Consolas', 'monospace'],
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
        /* Warm Brass / Academic Amber primary scale */
        brand: {
          50: '#fcf8ef',
          100: '#f7eccf',
          200: '#efd79b',
          300: '#e8bd66',
          400: '#dfa640',
          500: '#d99b38',
          600: '#b87720',
          700: '#945b19',
          800: '#764718',
          900: '#5e3816',
          950: '#351c08',
        },
        sapphire: {
          300: '#9ab9f8',
          400: '#6492f2',
          500: '#3b6fe0',
          600: '#1d4ed8',
          700: '#1a3ea6',
        },
        burgundy: {
          300: '#e28f9f',
          400: '#cf5e73',
          500: '#b3334c',
          600: '#961e36',
          700: '#761529',
        },
        terracotta: {
          300: '#eca58a',
          400: '#dc7a54',
          500: '#c45b35',
          600: '#a34625',
        },
        /* Warm Obsidian & Cotton Ivory editorial neutral scale */
        surface: {
          0: '#111110',
          950: '#161513',
          900: '#1f1e1b',
          800: '#2a2824',
          700: '#38352f',
          600: '#5c574f',
          500: '#7e7870',
          400: '#a8a29a',
          300: '#d5d0c5',
          200: '#e3dfd6',
          100: '#f0ede6',
          50: '#f8f6f2',
        },
        mint: {
          400: '#35c28e',
          500: '#2ba87b',
          600: '#0f6a4a',
        },
        coral: {
          500: '#c94a5e',
          600: '#a62c42',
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
