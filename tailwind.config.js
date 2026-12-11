/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        hexid: {
          bg: '#f5f4ef',
          text: '#1f1e1d',
          muted: '#6b6a68',
          border: '#e5e4df',
          sidebar: '#1a1a1a',
          sidebarHover: '#2a2a2a',
          accent: '#3d3d3d',
          card: '#ffffff',
          success: '#2d6a4f',
          warning: '#b08968',
          danger: '#9b2226',
          info: '#1d3557',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.08)',
      }
    },
  },
  plugins: [],
}
