/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#030712',
        obsidian: '#080e1a',
        surface: {
          DEFAULT: '#0e131f',
          low: '#161c28',
          mid: '#1a202c',
          high: '#242a36',
          highest: '#2f3542',
        },
        aqua: {
          primary: '#4fdbc8',
          container: '#14b8a6',
          fixed: '#71f8e4',
        },
        hydro: {
          secondary: '#7bd0ff',
          container: '#00a6e0',
        },
        eco: {
          tertiary: '#4edea3',
          container: '#16bb83',
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
