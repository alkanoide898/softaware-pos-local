/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Rojo cereza de la marca (Puka y Garu Sushi)
        brand: {
          50: '#fff1f3',
          100: '#ffe1e5',
          200: '#ffc7cf',
          300: '#ff9daa',
          400: '#ff667b',
          500: '#f83a55',
          600: '#e11d3f',
          700: '#bd1434',
          800: '#9d1531',
          900: '#84162f',
          950: '#480812',
        },
        // Tinta cálida (reemplaza los grises fríos en textos y superficies oscuras)
        ink: {
          50: '#faf7f8',
          100: '#f2ecee',
          200: '#e4d9dd',
          300: '#cbb9c1',
          400: '#9c8791',
          500: '#735e68',
          600: '#57434d',
          700: '#40303a',
          800: '#2c1e26',
          900: '#1f1218',
          950: '#140a0f',
        },
        // Fondos crema y blush del local
        cream: {
          50: '#fffdf9',
          100: '#fff8ef',
          200: '#ffefdd',
          300: '#ffe1c4',
        },
        blush: '#ffe4e8',
      },
      fontFamily: {
        sans: ['"Nunito Variable"', 'Nunito', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Fredoka Variable"', 'Fredoka', '"Nunito Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 12px 30px -14px rgba(225, 29, 63, 0.28), 0 2px 6px -2px rgba(31, 18, 24, 0.06)',
        pop: '0 14px 28px -12px rgba(225, 29, 63, 0.55)',
        card: '0 1px 2px rgba(31, 18, 24, 0.04), 0 10px 26px -20px rgba(31, 18, 24, 0.35)',
      },
      keyframes: {
        'float-soft': {
          '0%, 100%': { transform: 'translateY(0) rotate(-3deg)' },
          '50%': { transform: 'translateY(-7px) rotate(3deg)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'heart-beat': {
          '0%, 100%': { transform: 'scale(1)' },
          '15%': { transform: 'scale(1.12)' },
          '30%': { transform: 'scale(0.98)' },
          '45%': { transform: 'scale(1.06)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
      },
      animation: {
        'float-soft': 'float-soft 5s ease-in-out infinite',
        'float-slow': 'float-soft 7s ease-in-out infinite',
        'pop-in': 'pop-in 0.35s ease-out both',
        'heart-beat': 'heart-beat 1.8s ease-in-out infinite',
        wiggle: 'wiggle 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
