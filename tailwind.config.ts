import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* ---- سند: the seal identity. One source: src/app/sanad.css ---- */
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        card: { DEFAULT: 'hsl(var(--card) / <alpha-value>)', foreground: 'hsl(var(--card-foreground) / <alpha-value>)' },
        popover: { DEFAULT: 'hsl(var(--popover) / <alpha-value>)', foreground: 'hsl(var(--popover-foreground) / <alpha-value>)' },
        primary: { DEFAULT: 'hsl(var(--primary) / <alpha-value>)', foreground: 'hsl(var(--primary-foreground) / <alpha-value>)' },
        secondary: { DEFAULT: 'hsl(var(--secondary) / <alpha-value>)', foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)' },
        surface: { DEFAULT: 'hsl(var(--surface) / <alpha-value>)', foreground: 'hsl(var(--surface-foreground) / <alpha-value>)' },
        'muted-foreground': 'hsl(var(--muted-foreground) / <alpha-value>)',
        accent: { DEFAULT: 'hsl(var(--accent) / <alpha-value>)', foreground: 'hsl(var(--accent-foreground) / <alpha-value>)' },
        destructive: { DEFAULT: 'hsl(var(--destructive) / <alpha-value>)', foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)' },
        paper: 'hsl(var(--paper) / <alpha-value>)',
        field: 'hsl(var(--field) / <alpha-value>)',
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        ring: 'hsl(var(--ring) / <alpha-value>)',
        obsidian: 'rgb(var(--c-obsidian) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        tint: 'rgb(var(--c-tint) / <alpha-value>)',
        lime: {
          DEFAULT: 'rgb(var(--c-lime) / <alpha-value>)',
          soft: '#4A56DE',
          deep: '#3341AC',
          ink: 'rgb(var(--c-lime-ink) / <alpha-value>)',
        },
        plum: {
          DEFAULT: 'rgb(var(--c-plum) / <alpha-value>)',
          soft: '#917BD6',
          deep: '#3341AC',
          ink: 'rgb(var(--c-plum-ink) / <alpha-value>)',
        },
        ivory: 'rgb(var(--c-ivory) / <alpha-value>)',
        graphite: 'rgb(var(--c-graphite) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        lavender: 'rgb(var(--c-lavender) / <alpha-value>)',
        coral: 'rgb(var(--c-coral) / <alpha-value>)',
        peach: 'rgb(var(--c-peach) / <alpha-value>)',
        pink: 'rgb(var(--c-pink) / <alpha-value>)',
        emerald: { DEFAULT: 'rgb(var(--c-emerald) / <alpha-value>)', soft: 'rgb(var(--c-emerald) / <alpha-value>)' },
        gold: { DEFAULT: '#A98EDC', soft: '#C6B4EE', deep: '#917BD6' },
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        editorial: ['var(--font-editorial)', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.06em' }],
      },
      borderRadius: { xs: '6px', sm: '10px', md: '14px', lg: '20px', xl: '28px' },
      boxShadow: {
        glass: '0 24px 60px -30px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.10)',
        'glow-lime': '0 0 0 1px rgba(44,72,233,0.35), 0 0 34px -6px rgba(44,72,233,0.30)',
        'glow-plum': '0 0 60px -18px rgba(109,95,187,0.45)',
      },
      transitionTimingFunction: { signature: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(2%,-3%,0) scale(1.08)' } },
        shimmer: { '0%': { backgroundPosition: '0% 50%' }, '100%': { backgroundPosition: '100% 50%' } },
        pulseGlow: { '0%,100%': { opacity: '0.35' }, '50%': { opacity: '0.75' } },
      },
      animation: {
        rise: 'rise 0.5s cubic-bezier(0.22,1,0.36,1) backwards',
        drift: 'drift 22s ease-in-out infinite',
        shimmer: 'shimmer 8s linear infinite',
        pulseGlow: 'pulseGlow 7s ease-in-out infinite',
      },
    },
  },
  plugins: [animate],
};
export default config;
