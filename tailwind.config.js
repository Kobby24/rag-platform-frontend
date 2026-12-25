/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        'pure-dark': '#000000',
        'deep-slate': '#0f172a',
        'deep-slate-2': '#1e293b',
        teal: '#0A7C6E',
        'teal-dark': '#086A5E',
        'teal-light': '#3CC9B5', // teal for text on dark surfaces (AA contrast)
        amber: '#F59E0B',
        coral: '#FF6B35',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(10, 124, 110, 0.4), 0 0 40px rgba(10, 124, 110, 0.22)',
        'glow-amber': '0 0 0 1px rgba(245, 158, 11, 0.4), 0 0 32px rgba(245, 158, 11, 0.2)',
      },
      backgroundImage: {
        'radial-soft': 'radial-gradient(circle at top, rgba(10,124,110,0.16), transparent 35%), radial-gradient(circle at 80% 20%, rgba(245,158,11,0.1), transparent 25%)',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['SFMono-Regular', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
