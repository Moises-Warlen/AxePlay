/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        mystra: {
          abyss: "#07050A",
          obsidian: "#110D1A",
          nebula: "#1C142B",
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
