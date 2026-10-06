import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0b1220", soft: "#111a2e", line: "#1f2a44" },
        pitch: { DEFAULT: "#15803d", dark: "#14532d", light: "#22c55e" },
        brand: { DEFAULT: "#0f766e", 50: "#f0fdfa", 100: "#ccfbf1", 500: "#14b8a6", 600: "#0d9488", 700: "#0f766e" },
      },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(15,23,42,.06), 0 4px 16px rgba(15,23,42,.04)" },
    },
  },
  plugins: [],
};
export default config;
