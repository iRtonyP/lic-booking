import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#0A0A0A',
          secondary: '#111111',
          gold: '#C9A96E',
          purple: '#7B2D8B',
          pink: '#E91E8C',
        },
      },
    },
  },
  plugins: [],
}
export default config
