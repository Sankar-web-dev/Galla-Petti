/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Every `*-green-*` class resolves through the --accent-* CSS variables
        // set by `vars()` at the app root (see src/constants/colors.ts).
        green: {
          50: 'var(--accent-50)',
          100: 'var(--accent-100)',
          200: 'var(--accent-200)',
          300: 'var(--accent-300)',
          400: 'var(--accent-400)',
          500: 'var(--accent-500)',
          600: 'var(--accent-600)',
          700: 'var(--accent-700)',
          800: 'var(--accent-800)',
          900: 'var(--accent-900)',
          950: 'var(--accent-950)',
        },
        primary: {
          DEFAULT: 'var(--accent-600)',
          dark: 'var(--accent-900)',
          light: 'var(--accent-100)',
        },
        income: 'var(--accent-600)',
        expense: '#DC2626',
        warning: '#F59E0B',
        surface: {
          light: '#F8FAFC',
          cardLight: '#FFFFFF',
          dark: '#0F172A',
          cardDark: '#1E293B',
        },
      },
    },
  },
  plugins: [],
};
