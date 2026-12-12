/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        navy: { 900: '#0f1b33', 800: '#16223d', 700: '#1e2d4d', 600: '#2a3a5c' },
        brand: { DEFAULT: '#1d4ed8', dark: '#1e40af', soft: '#e8eefc' },
        paper: '#f6f8fc',
      },
      boxShadow: { card: '0 1px 2px rgba(15,27,51,.04), 0 1px 3px rgba(15,27,51,.06)' },
    },
  },
  plugins: [],
}
