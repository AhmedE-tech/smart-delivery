/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#3b5998',
          600: '#1a365d',
          700: '#152a4a',
          800: '#0f1f38',
          900: '#0a1628',
        }
      }
    },
  },
  plugins: [],
}
