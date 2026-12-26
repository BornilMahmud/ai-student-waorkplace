/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: 'var(--md-surface)',
        'surface-low': 'var(--md-surface-low)',
        'surface-container': 'var(--md-surface-container)',
        'surface-high': 'var(--md-surface-high)',
        'on-surface': 'var(--md-on-surface)',
        'on-surface-variant': 'var(--md-on-surface-variant)',
        primary: 'var(--md-primary)',
        'on-primary': 'var(--md-on-primary)',
        'primary-container': 'var(--md-primary-container)',
        'on-primary-container': 'var(--md-on-primary-container)',
        success: 'var(--md-success)',
        'success-container': 'var(--md-success-container)',
        'on-success-container': 'var(--md-on-success-container)',
        warn: 'var(--md-warn)',
        'warn-container': 'var(--md-warn-container)',
        'on-warn-container': 'var(--md-on-warn-container)',
        danger: 'var(--md-danger)',
        'danger-container': 'var(--md-danger-container)',
        'on-danger-container': 'var(--md-on-danger-container)',
        scrim: 'var(--md-scrim)',
      },
      borderRadius: {
        control: '14px',
        card: '20px',
        sheet: '28px',
      },
      transitionTimingFunction: {
        'ios-spring': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
};
