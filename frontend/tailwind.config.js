/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        // One family: Inter everywhere. `serif` is kept as an alias so older
        // `font-serif` headings pick up Inter too.
        serif: ['"Inter Variable"', 'Inter', '-apple-system', 'sans-serif'],
        sans:  ['"Inter Variable"', 'Inter', '-apple-system', 'sans-serif'],
        mono:  ['"JetBrains Mono Variable"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      // Frosted paper palette: a warm off-white page, milky frosted cards,
      // near-black ink, a logo-green accent and burnt orange. Keep in sync with
      // styles/brand-tokens.css.
      colors: {
        paper:  '#f2ede2',  bg: '#f2ede2',
        side:   '#ebe5d8',          // recessed fill (chips, wells)
        card:   '#fffcf6',  panel: '#fffcf6',
        panel2: '#f6f1e6',
        ink:    '#1c1a16',  text: '#1c1a16',
        'ink-soft':  '#48433a',
        'ink-muted': '#6b6455',  muted: '#6b6455',
        cream:  '#fffdf8',          // text on coloured fills
        line:   'rgba(28,26,22,0.10)',
        'line-strong': 'rgba(28,26,22,0.18)',
        // Accent channels live in index.css (:root --ct-accent-rgb) so the
        // whole app re-themes from one place.
        accent: 'rgb(var(--ct-accent-rgb) / <alpha-value>)',
        'accent-deep': 'rgb(var(--ct-accent-deep-rgb) / <alpha-value>)',
        'accent-tint': 'rgb(var(--ct-accent-rgb) / 0.10)',
        sage:   '#3c7a4e',  'sage-deep': '#2c5e3b',  accent2: '#3c7a4e',
        ochre:  '#c98a12',  accent3: '#c98a12',
        danger: '#b8321f',
        // semantic skill colors
        skill: {
          power: '#c0442b', crimp: '#c58a14', dynamic: '#2f6f9e',
          technique: '#4f7f3a', mobility: '#8e4f86',
        },
      },
      // The type steps from docs/superpowers/specs/2026-12-06-design-language.md.
      // xs, sm and base keep Tailwind's 12, 14 and 16 (16 stops iOS zooming
      // into inputs); the larger names snap to the scale.
      fontSize: {
        lg:    ['17px', { lineHeight: '1.3' }],
        xl:    ['21px', { lineHeight: '1.2' }],
        '2xl': ['28px', { lineHeight: '1.1' }],
        '3xl': ['34px', { lineHeight: '1.05' }],
        '4xl': ['40px', { lineHeight: '1.05' }],
      },
      // Motion tokens, matching lib/motion.js. Plain `transition` classes
      // get the quick timing and the ease-out curve by default.
      transitionDuration: {
        DEFAULT: '180ms',
        instant: '120ms',
        quick: '180ms',
        standard: '240ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)',
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      // Three radii by level: 12 for inner items, 20 for cards and photos,
      // 28 for sheets. Pills use rounded-full.
      borderRadius: {
        md:   '12px',
        lg:   '12px',
        xl:   '20px',
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        // Frosted card: bright top edge, a hairline, a soft warm lift.
        frost: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(60,45,20,0.06), 0 10px 28px rgba(60,45,20,0.07)',
        // Floating chrome and sheets.
        float: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 36px rgba(60,45,20,0.16)',
      },
      borderColor: {
        outline: 'rgba(28,26,22,0.10)',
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
