/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Page & surface
        surface: '#F6F9FC',
        border: '#E3E8EE',

        // Text
        navy: '#0A2540',
        muted: '#5B6B7F',

        // Primary
        indigo: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          tint: '#EEF0FF',
        },

        // Semantic (status only)
        green: '#1A8F5C',
        amber: '#B7791F',
        red: '#C53030',

        // Accent
        sage: '#9CAF88',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        hindi: ['"Noto Sans Devanagari"', '"Inter"', 'sans-serif'],
      },
      fontSize: {
        'page-title': ['1.75rem', { lineHeight: '1.2', fontWeight: '600' }],
        'section-title': ['1.125rem', { lineHeight: '1.3', fontWeight: '600' }],
      },
      boxShadow: {
        card: '0 1px 2px rgba(10,37,64,.06), 0 8px 24px rgba(10,37,64,.06)',
        'card-hover': '0 2px 4px rgba(10,37,64,.08), 0 12px 32px rgba(10,37,64,.08)',
        dropdown: '0 4px 16px rgba(10,37,64,.12)',
      },
      borderRadius: {
        card: '12px',
        btn: '8px',
      },
    },
  },
  plugins: [],
};
