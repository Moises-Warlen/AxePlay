/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        mystra: {
          abyss: "#06040A",
          obsidian: "#100B18",
          nebula: "#1A1228",
          purpleDeep: "#2E1065",
          purpleGlow: "#7E22CE",
          gold: "#D4AF37",
          goldLight: "#F5D061",
          goldMuted: "#8A6D1F",
        },
      },
    },
  },
  plugins: [],
};
