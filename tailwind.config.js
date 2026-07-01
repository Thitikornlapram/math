/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        kanit: ['Kanit', 'sans-serif'],
      },
      colors: {
        bg: '#0d0d1a',
        surface: '#1a1a2e',
        bubble: {
          a: '#f7b731',
          b: '#4bcffa',
          c: '#a29bfe',
        },
        result: {
          correct: '#0be881',
          wrong: '#ff5e57',
        },
        op: {
          add: '#f7b731',
          minus: '#ff5e57',
          multiply: '#a29bfe',
          divide: '#4bcffa',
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
