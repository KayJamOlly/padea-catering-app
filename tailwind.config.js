/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './app/components/**/*.{vue,js,ts}',
    './app/layouts/**/*.vue',
    './app/pages/**/*.vue',
    './app/composables/**/*.{js,ts}',
    './app/plugins/**/*.{js,ts}',
    './app/app.vue',
    './app/error.vue',
  ],
  theme: {
    extend: {
      colors: {
        // Padea brand maroon/crimson, sampled from the brand material + UI example.
        brand: {
          50: '#fdf2f4',
          100: '#fbe3e7',
          200: '#f6c7d0',
          300: '#ee9aab',
          400: '#e26380',
          500: '#d23a5d',
          600: '#bd2148',
          700: '#9e183b',
          800: '#7d1430', // primary sidebar
          900: '#5c0d22',
          950: '#3a0715',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
      },
    },
  },
  plugins: [],
}
