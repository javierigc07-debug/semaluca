/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#1a1c23',
          800: '#23262d',
          700: '#2c3038'
        },
        accent: {
          blue: '#0a2f69ff',
          green: '#18753aff',
          red: '#ef4444',
          yellow: '#27914ad0',
          purple: '#8b5cf6'
        }
      }
    },
  },
  plugins: [],
}
