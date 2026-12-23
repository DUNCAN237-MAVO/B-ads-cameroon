import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0b0a",
        gold: "#d8ad4c",
        paper: "#f8f6f0",
      },
    },
  },
  plugins: [],
};

export default config;
