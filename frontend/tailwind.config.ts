import type { Config } from "tailwindcss";

const config: Config = {
  // This is the crucial line that enables manual theme switching.
  darkMode: "class", 
  
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // This makes the Geist fonts available to Tailwind
        sans: ["var(--font-inter)",'var(--font-geist-sans)'],
        mono: ['var(--font-geist-mono)'],
      }
    },
  },
  plugins: [
    require("@tailwindcss/typography"),
  ],
};
export default config;