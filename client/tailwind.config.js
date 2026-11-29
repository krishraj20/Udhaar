/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#F7F5EF',
        sage: {
          DEFAULT: '#9CAF88',
          soft: '#E4EBDB',
        },
        ink: '#26301F',
        danger: '#B5533C',
        mustard: '#E3B448',
      },
      fontFamily: {
        heading: ['"Unbounded"', '"Archivo Black"', 'sans-serif'],
        body: ['"Outfit"', 'sans-serif'],
        hindi: ['"Noto Sans Devanagari"', 'sans-serif'],
      },
      boxShadow: {
        sticker: '4px 4px 0px #26301F',
        'sticker-hover': '2px 2px 0px #26301F',
        'sticker-press': '0px 0px 0px #26301F',
        card: '0 2px 8px rgba(38, 48, 31, 0.10)',
        nav: '0 4px 20px rgba(38, 48, 31, 0.08)',
      },
      borderRadius: {
        pill: '9999px',
      },
      fontSize: {
        'display': ['3rem', { lineHeight: '1.05', letterSpacing: '-0.02em', fontWeight: '800' }],
        'heading': ['1.75rem', { lineHeight: '1.1', letterSpacing: '-0.01em', fontWeight: '700' }],
        'subheading': ['1.125rem', { lineHeight: '1.2', fontWeight: '600' }],
      },
    },
  },
  plugins: [],
};

