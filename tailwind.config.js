/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand
        electric: { DEFAULT: '#3B82F6', 50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 300: '#93C5FD', 400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8', 900: '#1E3A8A' },
        violet:   { DEFAULT: '#7C3AED', 50: '#F5F3FF', 100: '#EDE9FE', 400: '#A78BFA', 500: '#8B5CF6', 600: '#7C3AED', 700: '#6D28D9', 900: '#4C1D95' },
        // Dark theme
        navy:     { DEFAULT: '#0B1426', 800: '#0F1C35', 700: '#142344', 600: '#1A2D55', 500: '#1E3A6E', 400: '#2A4A80' },
        // Light theme surfaces
        bg:       'var(--color-bg)',
        surface:  'var(--color-surface)',
        border:   'var(--color-border)',
        // Text
        text: {
          primary:   'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted:     'var(--color-text-muted)',
        },
        // Status
        success:  { DEFAULT: '#10B981', light: '#D1FAE5' },
        warning:  { DEFAULT: '#F59E0B', light: '#FEF3C7' },
        danger:   { DEFAULT: '#EF4444', light: '#FEE2E2' },
        info:     { DEFAULT: '#3B82F6', light: '#DBEAFE' },
      },
      borderRadius: {
        xl2: '14px', xl3: '18px', xl4: '24px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card:        '0 1px 3px 0 rgb(0 0 0 / 0.07), 0 1px 2px -1px rgb(0 0 0 / 0.05)',
        'card-hover':'0 8px 30px -4px rgb(59 130 246 / 0.15), 0 2px 8px -2px rgb(0 0 0 / 0.08)',
        glass:       '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
        modal:       '0 24px 64px -12px rgb(0 0 0 / 0.25)',
        sidebar:     '4px 0 24px -4px rgb(0 0 0 / 0.2)',
        glow:        '0 0 20px rgb(59 130 246 / 0.35)',
        'glow-v':    '0 0 20px rgb(124 58 237 / 0.35)',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)',
        'gradient-dark':  'linear-gradient(135deg, #0B1426 0%, #142344 100%)',
        'gradient-card':  'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(124,58,237,0.08) 100%)',
      },
      animation: {
        'float':    'float 6s ease-in-out infinite',
        'float-r':  'float 5s ease-in-out infinite reverse',
        'pulse-slow':'pulse 3s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-16px)' },
        },
      },
    },
  },
  plugins: [],
};
