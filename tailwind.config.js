/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        forest: { 950: '#06352a', 900: '#0a4636', 800: '#0e5a45', 700: '#137056' },
        brand: { DEFAULT: '#12804f', dark: '#0d6a40', soft: '#e3f4ea' },
        accent: { DEFAULT: '#f5a524', dark: '#d98a0b', soft: '#fff3dc' },
        // every existing "blue" tint in the app now renders as a calm teal-green
        blue: { 50: '#effaf6', 100: '#d6f0e6', 200: '#aee1cd', 300: '#7ccdb0', 400: '#45b28f', 500: '#1f9a76', 600: '#12805f', 700: '#0f6b50', 800: '#0d5742', 900: '#0b4636' },
        paper: '#f2f6f3',
      },
      boxShadow: { card: '0 1px 2px rgba(6,53,42,.04), 0 4px 14px -6px rgba(6,53,42,.10)', glow: '0 6px 18px -6px rgba(245,165,36,.55)' },
    },
  },
  plugins: [],
}
