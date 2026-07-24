/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#0b6b3a',
          dark: '#064a28',
          light: '#0f8a4c',
        },
        roulette: {
          red: '#d1122b',
          black: '#1b1b1b',
          green: '#0b8a3a',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
