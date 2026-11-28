import type { Config } from "tailwindcss";

const withAlpha = (varName: string) => `rgb(var(${varName}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          DEFAULT: withAlpha("--color-ocean"),
          light: withAlpha("--color-ocean-light"),
          dark: withAlpha("--color-ocean-dark"),
        },
        sand: {
          DEFAULT: withAlpha("--color-sand"),
          light: withAlpha("--color-sand-light"),
          dark: withAlpha("--color-sand-dark"),
        },
        slate: {
          DEFAULT: withAlpha("--color-ink"),
        },
        surface: withAlpha("--color-surface"),
        card: withAlpha("--color-card"),
        gray: {
          50: withAlpha("--color-gray-50"),
          100: withAlpha("--color-gray-100"),
          200: withAlpha("--color-gray-200"),
          300: withAlpha("--color-gray-300"),
          400: withAlpha("--color-gray-400"),
          500: withAlpha("--color-gray-500"),
          600: withAlpha("--color-gray-600"),
          700: withAlpha("--color-gray-700"),
          800: withAlpha("--color-gray-800"),
          900: withAlpha("--color-gray-900"),
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      keyframes: {
        badgePop: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'badge-pop': 'badgePop 180ms ease-out',
        'slide-up': 'slideUp 220ms ease-out',
      },
    },
  },
  plugins: [],
};
export default config;
