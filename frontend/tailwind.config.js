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
      // Dark palette. Source: src/styles/tokens.js and the --ct-* channel
      // variables in src/index.css. Legacy names are aliases. In Tailwind,
      // `accent` stays green (an alias of primary); the orange is `orange`.
      colors: {
        bg: 'rgb(var(--ct-bg) / <alpha-value>)',     paper: 'rgb(var(--ct-bg) / <alpha-value>)',   panel: 'rgb(var(--ct-bg) / <alpha-value>)',
        card: 'rgb(var(--ct-card) / <alpha-value>)',
        tile: 'rgb(var(--ct-tile) / <alpha-value>)',  side: 'rgb(var(--ct-tile) / <alpha-value>)',  panel2: 'rgb(var(--ct-tile) / <alpha-value>)',
        line: 'rgb(var(--ct-line) / <alpha-value>)',  'line-strong': '#34393a',
        text: 'rgb(var(--ct-text) / <alpha-value>)',  ink: 'rgb(var(--ct-text) / <alpha-value>)',
        muted: 'rgb(var(--ct-muted) / <alpha-value>)',  'ink-soft': 'rgb(var(--ct-muted) / <alpha-value>)',
        faint: 'rgb(var(--ct-faint) / <alpha-value>)',  'ink-muted': 'rgb(var(--ct-faint) / <alpha-value>)',
        primary: 'rgb(var(--ct-primary) / <alpha-value>)',
        'on-primary': 'rgb(var(--ct-on-primary) / <alpha-value>)',  cream: 'rgb(var(--ct-on-primary) / <alpha-value>)',
        accent: 'rgb(var(--ct-primary) / <alpha-value>)',  'accent-deep': 'rgb(var(--ct-primary) / <alpha-value>)',
        sage: 'rgb(var(--ct-primary) / <alpha-value>)',  'sage-deep': 'rgb(var(--ct-primary) / <alpha-value>)',  accent2: 'rgb(var(--ct-primary) / <alpha-value>)',
        'accent-tint': 'rgb(var(--ct-primary) / 0.12)',
        orange: 'rgb(var(--ct-accent) / <alpha-value>)',  ochre: 'rgb(var(--ct-accent) / <alpha-value>)',  accent3: 'rgb(var(--ct-accent) / <alpha-value>)',
        danger: 'rgb(var(--ct-danger) / <alpha-value>)',
        // semantic skill colors
        skill: {
          power: '#ff6952', crimp: '#f2ba36', dynamic: '#53a3ea',
          technique: '#84c757', mobility: '#bd80db',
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
        fill: '500ms',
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
        frost: '0 1px 0 rgba(255,255,255,0.04) inset, 0 10px 30px rgba(0,0,0,0.35)',
        // Floating chrome and sheets (glass).
        float: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 40px rgba(0,0,0,0.45)',
      },
      borderColor: {
        outline: 'rgb(var(--ct-line) / <alpha-value>)',
      },
      animation: {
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
