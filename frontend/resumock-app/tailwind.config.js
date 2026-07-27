/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#11150a',
          dim: '#11150a',
          bright: '#373b2e',
          lowest: '#0c0f06',
          low: '#191d12',
          container: '#1d2115',
          'container-high': '#282b1f',
          high: '#282b1f',
          highest: '#33362a',
        },
        'dark-section': '#15131F',
        'on-surface': {
          DEFAULT: '#e1e4d2',
          variant: '#c3c9af',
        },
        outline: {
          DEFAULT: '#8d937c',
          variant: '#434935',
        },
        primary: {
          DEFAULT: '#bef443',
          hover: '#a3d724',
        },
        'on-primary': '#141f00',
        secondary: {
          DEFAULT: '#7C5CFA',
          light: '#B49CFF',
        },
        'on-secondary': '#ffffff',
        error: {
          DEFAULT: '#ffb4ab',
          container: '#93000a',
        },
        warning: '#ffd043',
        success: '#bef443',
      },
      fontFamily: {
        main: ['Hanken Grotesk', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        sm: '0.25rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1.5rem',
        full: '9999px',
      },
    },
  },
  plugins: [],
}
