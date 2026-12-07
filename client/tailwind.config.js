/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: 'var(--cb-surface-2)',
        border: 'var(--cb-line)',
        navy: 'rgb(var(--cb-text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--cb-muted-rgb) / <alpha-value>)',
        indigo: {
          DEFAULT: 'rgb(var(--cb-primary-rgb) / <alpha-value>)',
          hover: 'var(--cb-primary-ink)',
          tint: 'var(--cb-primary-soft)',
        },
        green: 'rgb(var(--cb-up-rgb) / <alpha-value>)',
        amber: 'rgb(var(--cb-warn-rgb) / <alpha-value>)',
        red: 'rgb(var(--cb-down-rgb) / <alpha-value>)',
        sage: 'rgb(var(--cb-c3-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '"Inter"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Kannada"',
          '"Segoe UI"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        hindi: ['"Noto Sans Devanagari"', '"Inter"', 'sans-serif'],
        kannada: ['"Noto Sans Kannada"', '"Inter"', 'sans-serif'],
      },
      fontSize: {
        'page-title': ['1.5rem', { lineHeight: '1.2', fontWeight: '600' }],
        'section-title': ['1rem', { lineHeight: '1.35', fontWeight: '600' }],
      },
      boxShadow: {
        card: 'var(--cb-shadow)',
        'card-hover': 'var(--cb-shadow-lift)',
        dropdown: 'var(--cb-shadow-pop)',
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      },
    },
  },
  plugins: [],
};
