/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B4A',
          50: '#EEF3F9',
          100: '#D5E1EF',
          200: '#ABC3DF',
          300: '#7DA2CC',
          400: '#4E7EB5',
          500: '#2E5C93',
          600: '#1D416F',
          700: '#142B4A',
          800: '#0E1F36',
          900: '#081322',
        },
        govblue: {
          DEFAULT: '#1769AA',
          50: '#EBF5FC',
          100: '#CCE5F8',
          200: '#9ACBF1',
          300: '#64AFE9',
          400: '#3590DF',
          500: '#1769AA',
          600: '#12558B',
          700: '#0E426D',
          800: '#092F4E',
          900: '#051C30',
        },
        saffron: {
          DEFAULT: '#F2A900',
          50: '#FFF9E6',
          100: '#FEF0C2',
          200: '#FDE089',
          300: '#FBCD4B',
          400: '#F8BA1A',
          500: '#F2A900',
          600: '#C98900',
          700: '#9B6800',
        },
        surface: '#F7F9FC',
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
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(20, 43, 74, 0.06), 0 1px 2px -1px rgba(20, 43, 74, 0.04)',
        elevated: '0 10px 25px -5px rgba(20, 43, 74, 0.08), 0 4px 10px -4px rgba(20, 43, 74, 0.04)',
      },
    },
  },
  plugins: [],
};
