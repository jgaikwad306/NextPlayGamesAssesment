/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base:    '#07070F',
          surface: '#0C0C18',
          card:    '#111120',
          hover:   '#17172A',
          overlay: 'rgba(0,0,0,0.75)',
        },
        border: {
          subtle:  'rgba(255,255,255,0.05)',
          default: 'rgba(255,255,255,0.09)',
          strong:  'rgba(255,255,255,0.16)',
        },
        accent: {
          DEFAULT: '#6366F1',
          hover:   '#4F52D9',
          muted:   'rgba(99,102,241,0.12)',
          glow:    'rgba(99,102,241,0.25)',
        },
        text: {
          primary:   '#EEEEF2',
          secondary: '#8A8AA8',
          muted:     '#4E4E65',
        },
        priority: {
          high:   '#F43F5E',
          normal: '#F59E0B',
          low:    '#3F4656',
        },
        col: {
          todo:        '#4E4E65',
          in_progress: '#6366F1',
          in_review:   '#F59E0B',
          done:        '#10B981',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        card:       '0 1px 2px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.03)',
        'card-up':  '0 8px 32px rgba(0,0,0,0.6), 0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)',
        modal:      '0 32px 80px rgba(0,0,0,0.8), 0 8px 24px rgba(0,0,0,0.5)',
        glow:       '0 0 20px rgba(99,102,241,0.3)',
        'glow-sm':  '0 0 8px rgba(99,102,241,0.2)',
      },
      animation: {
        'fade-in':   'fadeIn 0.12s ease-out',
        'slide-up':  'slideUp 0.18s cubic-bezier(0.16,1,0.3,1)',
        'scale-in':  'scaleIn 0.15s cubic-bezier(0.16,1,0.3,1)',
        'pop':       'pop 0.12s cubic-bezier(0.16,1,0.3,1)',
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
