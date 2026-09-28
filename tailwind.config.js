/** @type {import('tailwindcss').Config} */
// Paleta tomada de la calle: asfalto, pintura vial, el amarillo de los postes y
// cabezales venezolanos, y las tres lámparas (que solo se usan para estados de señal).
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        asphalt: {
          950: '#1b1d1f',
          900: '#222427',
          800: '#2a2d30',
          700: '#35393d',
          600: '#464b50',
          500: '#5d6368'
        },
        paint: {
          DEFAULT: '#eeeee8',
          dim: '#a9aeb2',
          faint: '#7b8186'
        },
        pole: {
          DEFAULT: '#f2c400',
          deep: '#c79f00'
        },
        lamp: {
          red: '#f2482f',
          amber: '#ffa826',
          green: '#25d49b'
        }
      },
      fontFamily: {
        sans: ['Overpass', 'system-ui', 'sans-serif'],
        mono: ['"Overpass Mono"', 'ui-monospace', 'monospace']
      },
      borderRadius: {
        head: '10px'
      }
    },
  },
  plugins: [],
}
