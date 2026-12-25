/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        kinetic: {
          bg: '#102D35',
          secondary: '#173E46',
          card: '#1B424A',
          cardHover: '#21505A',
          accent: '#77D8D0',
          accentLight: '#A5E8E2',
          text: '#F5FAFA',
          muted: '#B6C9CC',
          surface: '#F4F8F8',
          surfaceAlt: '#EBF2F2',
          ink: '#0F2A31',
          inkMuted: '#4A6369',
          border: 'rgba(165, 232, 226, 0.16)',
          borderLight: 'rgba(16, 45, 53, 0.10)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(8, 25, 30, 0.25)',
        glass: '0 8px 32px rgba(4, 18, 22, 0.35)',
        cardLight: '0 12px 32px -14px rgba(16, 45, 53, 0.12)',
        glow: '0 0 0 1px rgba(119, 216, 208, 0.28), 0 14px 36px -12px rgba(119, 216, 208, 0.22)',
      },
      backgroundImage: {
        'hero-radial':
          'radial-gradient(circle at 75% 32%, rgba(119, 216, 208, 0.16), transparent 45%), radial-gradient(circle at 18% 82%, rgba(23, 62, 70, 0.9), transparent 55%)',
        'subtle-grid':
          'linear-gradient(to right, rgba(165, 232, 226, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(165, 232, 226, 0.05) 1px, transparent 1px)',
        'light-grid':
          'linear-gradient(to right, rgba(16, 45, 53, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 45, 53, 0.04) 1px, transparent 1px)',
      },
      animation: {
        'float-slow': 'floatSlow 7s ease-in-out infinite',
        'float-delayed': 'floatSlow 8.5s ease-in-out 1.5s infinite',
        'fade-up': 'fadeUp 0.55s ease-out both',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
