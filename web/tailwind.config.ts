import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: "#D4AF37",
          deep: "#B8912C",
          dark: "#8A6A16",
          soft: "#F3E6B8",
        },
        deepblue: {
          DEFAULT: "#1D4ED8", // Rich royal deep blue
          glow: "#2563EB",    // Vibrant deep sapphire
          dark: "#0F172A",    // Deep midnight surface
          navy: "#1E3A8A",    // Classic deep navy
          soft: "#93C5FD",    // Soft readable blue for text
          ice: "#DBEAFE",     // Crisp highlight
        },
        blue: {
          DEFAULT: "#1D4ED8",
          glow: "#2563EB",
          dark: "#1E3A8A",
          soft: "#93C5FD",
        },
        ink: { DEFAULT: "#0B0B0C", soft: "#16161A", panel: "#111114" },
        navy: { DEFAULT: "#0A1F44", soft: "#1E3A8A", mist: "#DCE6F5" },
        paper: { DEFAULT: "#F7F4EC", alt: "#FBFAF6", line: "#E6DCAF" },
        signal: { green: "#1F7A4D", red: "#B3261E", amber: "#C07A00", muted: "#6B6A66" },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,11,12,.04), 0 12px 32px -18px rgba(11,11,12,.35)",
        glow: "0 0 0 1px rgba(212,175,55,.35), 0 18px 50px -24px rgba(212,175,55,.45)",
        glowBlue: "0 0 0 1px rgba(29,78,216,.45), 0 18px 50px -24px rgba(29,78,216,.55)",
      },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "none" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        "fade-up": "fade-up .35s ease-out both",
        shimmer: "shimmer 2.4s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
