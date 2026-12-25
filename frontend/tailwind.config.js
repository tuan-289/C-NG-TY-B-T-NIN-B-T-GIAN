/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ht: {
          black: '#070B14',
          navy: '#0B1730',
          navyLight: '#132548',
          gold: '#D4AF37',
          goldLight: '#F3D46B',
          silver: '#E2E8F0'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Roboto', 'sans-serif']
      }
    }
  },
  plugins: []
};
