/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: {
          base:    'var(--c-bg-base)',
          surface: 'var(--c-bg-surface)',
          card:    'var(--c-bg-card)',
          hover:   'var(--c-bg-hover)',
          overlay: 'rgba(0,0,0,0.75)',
        },
        border: {
          subtle:  'var(--c-border-subtle)',
          default: 'var(--c-border-default)',
          strong:  'var(--c-border-strong)',
        },
        accent: {
          DEFAULT: '#2563EB',
          hover:   '#1D4ED8',
          muted:   'rgba(37,99,235,0.12)',
          glow:    'rgba(37,99,235,0.30)',
        },
        text: {
          primary:   'var(--c-text-primary)',
          secondary: 'var(--c-text-secondary)',
          muted:     'var(--c-text-muted)',
        },
        priority: {
          high:   '#F43F5E',
          normal: '#F59E0B',
          low:    '#3F4656',
        },
        col: {
          todo:        '#6B7280',
          in_progress: '#5E6AD2',
          in_review:   '#F59E0B',
          done:        '#10B981',
        },
      },
      fontFamily: {
        sans: ['"Sora"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        card:      '0 2px 8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04)',
        'card-up': '0 10px 40px rgba(0,0,0,0.7), 0 0 30px rgba(37,99,235,0.12), inset 0 1px 0 rgba(255,255,255,0.06)',
        modal:     '0 40px 120px rgba(0,0,0,0.85), 0 0 60px rgba(37,99,235,0.1)',
        glow:      '0 0 28px rgba(37,99,235,0.45)',
        'glow-sm': '0 0 12px rgba(37,99,235,0.28)',
      },
      animation: {
        'fade-in':  'fadeIn 0.12s ease-out',
        'slide-up': 'slideUp 0.18s cubic-bezier(0.16,1,0.3,1)',
        'scale-in': 'scaleIn 0.15s cubic-bezier(0.16,1,0.3,1)',
        'pop':      'pop 0.12s cubic-bezier(0.16,1,0.3,1)',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                                           to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(6px)' },             to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.97) translateY(4px)' }, to: { opacity: '1', transform: 'scale(1) translateY(0)' } },
        pop:     { '0%': { transform: 'scale(0.95)' }, '60%': { transform: 'scale(1.02)' }, '100%': { transform: 'scale(1)' } },
      },
    },
  },
  plugins: [],
}
