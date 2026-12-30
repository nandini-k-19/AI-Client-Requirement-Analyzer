/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        db: {
          primary: '#789B82',
          forest: '#285943',
          'forest-dark': '#1F4634',
          sage: '#A8BFA8',
          'sage-light': '#EEF2EB',
          bg: '#F6F5EF',
          card: '#FFFFFF',
          text: '#26332C',
          muted: '#68766C',
          border: '#DFE6DD',
        },
        brand: {
          bg: '#F6F5EF',
          forest: '#285943',
          primary: '#789B82',
          sage: '#A8BFA8',
          tint: '#EEF2EB',
          text: '#26332C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      spacing: {
        4.5: '1.125rem',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(38, 51, 44, 0.04)',
        soft: '0 2px 14px -2px rgba(40, 89, 67, 0.06), 0 1px 3px rgba(38, 51, 44, 0.04)',
        card: '0 6px 24px -6px rgba(40, 89, 67, 0.08), 0 1px 3px rgba(38, 51, 44, 0.04)',
        glow: '0 10px 28px -8px rgba(40, 89, 67, 0.28)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
