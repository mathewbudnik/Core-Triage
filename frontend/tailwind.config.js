/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'serif'],
        sans:  ['"Inter Variable"', 'Inter', '-apple-system', 'sans-serif'],
        mono:  ['"JetBrains Mono Variable"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      // Guidebook palette: parchment paper, near-black ink, and one
      // topo-blue overprint accent. Keep in sync with styles/brand-tokens.css.
      colors: {
        paper:  '#ebe3d0',  bg: '#ebe3d0',
        side:   '#e3d9c2',
        card:   '#f7f2e6',  panel: '#f7f2e6',
        panel2: '#f0e9d9',
        ink:    '#1c1a16',  text: '#1c1a16',
        'ink-soft':  '#48433a',
        'ink-muted': '#6b6455',  muted: '#6b6455',
        cream:  '#fbf8f1',          // text on coloured fills
        line:   'rgba(28,26,22,0.14)',
        'line-strong': 'rgba(28,26,22,0.26)',
        accent: '#2747a8',  'accent-deep': '#1b347f',  'accent-tint': 'rgba(39,71,168,0.09)',
        sage:   '#3c7a4e',  'sage-deep': '#2c5e3b',  accent2: '#3c7a4e',
        ochre:  '#c98a12',  accent3: '#c98a12',
        danger: '#b8321f',
        // semantic skill colors
        skill: {
          power: '#c0442b', crimp: '#c58a14', dynamic: '#2f6f9e',
          technique: '#4f7f3a', mobility: '#8e4f86',
        },
      },
      borderColor: {
        outline: 'rgba(28,26,22,0.14)',
      },
      animation: {
        'pulse-slow':  'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':     'fadeIn 0.4s ease-out',
        'slide-up':    'slideUp 0.4s ease-out',
        'ct-shimmer':  'ctShimmer 1.4s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Diagnosis skeleton shimmer. Paired with a background-size of 200%
        // so the gradient highlight sweeps across the placeholder bar.
        ctShimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
