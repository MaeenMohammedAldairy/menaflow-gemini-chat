import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#080b14',
          900: '#0c111f',
          800: '#131a2b',
          700: '#1c2540',
          600: '#2a3557'
        },
        glow: {
          400: '#8b7cf8',
          500: '#6d5ef0',
          600: '#5a45e0'
        },
        mint: {
          400: '#3ddc97',
          500: '#22c58a'
        }
      },
      fontFamily: {
        sans: ['IBM Plex Sans Arabic', 'Segoe UI', 'system-ui', 'sans-serif']
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' }
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        }
      },
      animation: {
        floaty: 'floaty 7s ease-in-out infinite',
        rise: 'rise .5s ease-out both',
        shimmer: 'shimmer 2.4s linear infinite'
      }
    }
  },
  plugins: []
};

export default config;
