/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Unified 60:30:10 palette across both Landing Page and /app Workspace
        kinetic: {
          bg: '#0E110F',
          secondary: '#171B18',
          card: '#171B18',
          cardHover: '#212622',
          accent: '#D8F740',
          accentLight: '#E5FF63',
          text: '#F3F4EF',
          muted: '#A8B0A9',
          surface: '#F3F4EF',
          surfaceAlt: '#E6E8DF',
          ink: '#101411',
          inkMuted: '#101411',
          border: 'rgba(243, 244, 239, 0.12)',
          borderLight: 'rgba(16, 20, 17, 0.10)',
        },
        // Editorial 60:30:10 landing palette (60% Dominant Neutral / 30% Surface / 10% Volt Lime)
        luxe: {
          dark: '#0E110F',
          surface: '#171B18',
          surfaceAlt: '#212622',
          olive: '#5F6454',
          stone: '#F3F4EF',
          stoneAlt: '#E6E8DF',
          ink: '#101411',
          inkMuted: '#101411',
          muted: '#A8B0A9',
          lime: '#D8F740',
          limeHover: '#E5FF63',
          border: 'rgba(243, 244, 239, 0.12)',
          borderLight: 'rgba(16, 20, 17, 0.10)',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 14px 36px -18px rgba(0, 0, 0, 0.55)',
        glass: '0 10px 36px rgba(0, 0, 0, 0.45)',
        cardLight: '0 14px 34px -18px rgba(16, 20, 17, 0.14)',
        glow: '0 0 0 1px rgba(216, 247, 64, 0.35), 0 16px 38px -12px rgba(216, 247, 64, 0.28)',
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
