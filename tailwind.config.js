/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        indigo: {
          DEFAULT: '#4F46E5',
          dark: '#3730A3',
          soft: '#EEF2FF',
        },
        amber: {
          DEFAULT: '#D97706',
          soft: '#FEF3C7',
        },
        violet: {
          DEFAULT: '#7C3AED',
          soft: '#F3E8FF',
        },
        emerald: {
          DEFAULT: '#059669',
          soft: '#D1FAE5',
        },
        rose: {
          DEFAULT: '#DC2626',
          soft: '#FEE2E2',
        },
        slate: {
          text: '#0F172A',
          muted: '#475569',
          readonly: '#F1F5F9',
        },
        // Backward-compatibility mapped to new sleek palette
        "pastel-mint": "#ECFDF5",
        "pastel-mint-dark": "#059669",
        "pastel-lilac": "#EEF2FF",
        "pastel-lilac-dark": "#4F46E5",
        "pastel-blue": "#F0F9FF",
        "pastel-blue-dark": "#0284C7",
        "pastel-peach": "#FEF3C7",
        "pastel-peach-dark": "#D97706",
        "pastel-rose": "#FEE2E2",
        "pastel-rose-dark": "#DC2626",
        "soft-bg": "#F8FAFC",
        "soft-card": "rgba(255, 255, 255, 0.94)",
        "soft-text-main": "#0F172A",
        "soft-text-muted": "#475569",
        "soft-border": "rgba(203, 213, 225, 0.85)"
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
        '4xl': '1.5rem'
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(15, 23, 42, 0.04)',
        'card-lift': '0 12px 28px rgba(15, 23, 42, 0.075)',
        'xs': '0 1px 3px 0 rgba(15, 23, 42, 0.04)'
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', '"JetBrains Mono"', 'monospace']
      }
    },
  },
  plugins: [],
};
