/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 300: '#93C5FD', 400: '#60A5FA',
          500: '#3B82F6', 600: '#1D4ED8', 700: '#1E3A8A', 800: '#163573', 900: '#0B2A5B',
        },
        navy: '#0B2A5B',
        paper: '#F3F4F6',
        civic: '#1D4ED8',
        border: '#D1D5DB',
      },
      fontFamily: {
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
