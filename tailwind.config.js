/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0D0D12',
          surface: '#16161E',
          card: '#1E1E2A',
          hover: '#252535',
          overlay: 'rgba(0,0,0,0.6)',
        },
        border: {
          subtle: 'rgba(255,255,255,0.06)',
          default: 'rgba(255,255,255,0.10)',
          strong: 'rgba(255,255,255,0.18)',
        },
        accent: {
          DEFAULT: '#5E6AD2',
          hover: '#4F59C0',
          muted: 'rgba(94,106,210,0.15)',
        },
        text: {
          primary: '#F2F2F7',
          secondary: '#A0A0B0',
          muted: '#606070',
        },
        priority: {
          high: '#EF4444',
          normal: '#F59E0B',
          low: '#6B7280',
        },
        status: {
          todo: '#6B7280',
          in_progress: '#5E6AD2',
          in_review: '#F59E0B',
          done: '#10B981',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Inter"', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
        'card-hover': '0 4px 16px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3)',
        modal: '0 24px 64px rgba(0,0,0,0.7)',
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'slide-up': 'slideUp 0.2s ease-out',
        'scale-in': 'scaleIn 0.15s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.96)' }, to: { opacity: '1', transform: 'scale(1)' } },
      },
    },
  },
  plugins: [],
}
