/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "pastel-mint": "#EAF6EE",
        "pastel-mint-dark": "#317A57",
        "pastel-lilac": "#F4F0FA",
        "pastel-lilac-dark": "#6B588F",
        "pastel-blue": "#EDF5FC",
        "pastel-blue-dark": "#2B68A8",
        "pastel-peach": "#FDF5EA",
        "pastel-peach-dark": "#9A5D20",
        "pastel-rose": "#FEECEE",
        "pastel-rose-dark": "#B43B4E",
        "soft-bg": "#F6F8FC",
        "soft-card": "#FFFFFF",
        "soft-text-main": "#1E2A38",
        "soft-text-muted": "#697A8D",
        "soft-border": "#EEF2F6"
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.75rem',
        '4xl': '2.25rem'
      },
      boxShadow: {
        'soft': '0 8px 30px rgba(0, 0, 0, 0.03)',
        'card-lift': '0 12px 32px rgba(30, 42, 56, 0.05)',
        'xs': '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    },
  },
  plugins: [],
};
