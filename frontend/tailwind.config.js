/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe7ff',
          200: '#bdd2ff',
          300: '#93b4ff',
          400: '#5f8cff',
          500: '#3567ff',
          600: '#2349f5',
          700: '#1d3adc',
          800: '#2134b2',
          900: '#223287'
        }
      },
      boxShadow: {
        soft: '0 10px 35px rgba(15, 23, 42, 0.08)'
      }
    }
  },
  plugins: []
}
