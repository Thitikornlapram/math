/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        kanit: ['Kanit', 'sans-serif'],
      },
      colors: {
        bg: '#050b1f',
        surface: '#0b1636',
        bubble: {
          a: '#2563eb',
          b: '#38bdf8',
          c: '#4fd1c5',
          d: '#818cf8',
        },
        result: {
          correct: '#0be881',
          wrong: '#ff5e57',
        },
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(-20px)' },
          '50%': { transform: 'translateY(20px)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
