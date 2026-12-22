/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        navy: {
          950: '#0B121B',
          900: '#162436',
          800: '#1E3148',
          700: '#26405E',
        },
        brass: {
          400: '#C89B62',
          500: '#B5844A',
          600: '#9E6F36',
        },
        limestone: {
          50: '#FAF9F6',
          100: '#F7F5F0',
          200: '#E5E0D8',
          300: '#D4CDC1',
        },
      },
    },
  },
  plugins: [],
};
