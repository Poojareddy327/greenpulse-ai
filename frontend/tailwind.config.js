/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#8B4F24',      // Warm Chestnut Brown - Primary brand
        secondary: '#2D6A4F',    // Forest Green - Eco Secondary
        accent: '#B45309',       // Caramel Amber - Accent
        danger: '#B91C1C',       // Crimson for high emissions
        success: '#2D6A4F',      // Forest Green for good results
        warning: '#B45309',      // Amber
        bgDark: '#EADBC8',       // Warm Coffee Latte / Sand background
        bgDarker: '#DFCBB3',     // Warm Biscuit / Mocha Tan surface
        cardDark: '#F6EDE0',     // Creamy Coffee Foam card background
        cardLight: '#EFE2D1',    // Soft Latte elevated tint
        textLight: '#2C1B10',    // Deep Espresso Brown text
        textMuted: '#5F4533',    // Warm Cocoa secondary text
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #8B4F24 0%, #6F3D19 100%)',
        'gradient-secondary': 'linear-gradient(135deg, #2D6A4F 0%, #1B4332 100%)',
        'gradient-accent': 'linear-gradient(135deg, #B45309 0%, #92400E 100%)',
        'gradient-analytics': 'linear-gradient(135deg, #2D6A4F 0%, #40916C 45%, #8B4F24 100%)',
        'gradient-carbon': 'linear-gradient(135deg, #2D6A4F 0%, #6F3D19 100%)',
        'gradient-dark': 'linear-gradient(180deg, #EADBC8 0%, #E3D0B8 100%)',
        'gradient-mesh': 'radial-gradient(at 40% 20%, rgba(139, 79, 36, 0.1) 0%, transparent 50%), radial-gradient(at 80% 80%, rgba(45, 106, 79, 0.08) 0%, transparent 50%)',
      },
      boxShadow: {
        'glow-blue': '0 10px 25px -5px rgba(92, 51, 23, 0.16), 0 4px 10px -2px rgba(44, 27, 16, 0.08)',
        'glow-purple': '0 10px 25px -5px rgba(45, 106, 79, 0.16), 0 4px 10px -2px rgba(44, 27, 16, 0.08)',
        'glow-orange': '0 10px 25px -5px rgba(180, 83, 9, 0.18), 0 4px 10px -2px rgba(44, 27, 16, 0.08)',
        'glow-analytics': '0 12px 30px -6px rgba(92, 51, 23, 0.18), 0 4px 12px -2px rgba(44, 27, 16, 0.08)',
        'glow-multi': '0 14px 32px -8px rgba(92, 51, 23, 0.18), 0 6px 16px -4px rgba(44, 27, 16, 0.08)',
        'inner-glow': 'inset 0 0 12px rgba(139, 79, 36, 0.08)',
        'neon': '0 8px 24px -4px rgba(44, 27, 16, 0.1)',
      },
      animation: {
        float: 'float 8s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 2.5s linear infinite',
        gradient: 'gradientShift 8s ease infinite',
        'spin-slow': 'spin 8s linear infinite',
        'bounce-slow': 'bounce 3s infinite',
        'data-flow': 'dataFlow 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '33%': { transform: 'translate(30px, -30px) rotate(120deg)' },
          '66%': { transform: 'translate(-20px, 20px) rotate(240deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        dataFlow: {
          '0%, 100%': { opacity: 0.3, transform: 'translateY(0)' },
          '50%': { opacity: 1, transform: 'translateY(-10px)' },
        },
      },
      letterSpacing: {
        tighter: '-0.03em',
      },
    },
  },
  plugins: [],
}
