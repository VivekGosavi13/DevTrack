/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FAFC',
        surface: '#FFFFFF',
        sidebar: '#111827',
        ink: '#111827',
        muted: '#64748B',
        line: '#E2E8F0',
        accent: {
          DEFAULT: '#6366F1',
          50: '#EEF2FF',
          100: '#E0E7FF',
          600: '#4F46E5',
          700: '#4338CA',
        },
        success: { DEFAULT: '#16A34A', 50: '#F0FDF4' },
        warning: { DEFAULT: '#D97706', 50: '#FFFBEB' },
        danger: { DEFAULT: '#DC2626', 50: '#FEF2F2' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        pop: '0 12px 32px -12px rgba(15, 23, 42, 0.24)',
      },
      transitionDuration: {
        150: '150ms',
      },
    },
  },
  plugins: [],
};
