import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#000000",
        graphite: { 900: "#0E0F12", 800: "#16181C", 700: "#22252B", 600: "#2E323A", 500: "#3C414B" },
        silver: { 100: "#F2F3F5", 200: "#E3E5E9", 300: "#C7CBD1", 400: "#9CA2AB", 500: "#737983" },
        electric: { DEFAULT: "#2E7BFF", 300: "#7DB2FF", 400: "#5596FF", 600: "#1F5FD6", 700: "#1747A3" },
        // Semantic tokens backed by CSS variables (switch with light/dark mode)
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        raised: "rgb(var(--raised) / <alpha-value>)",
        fg: "rgb(var(--fg) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-archivo)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      fontSize: {
        // Modular scale (1.25) — The Elements of Typographic Style inspired
        "display-xl": ["clamp(3.2rem, 9vw, 8.5rem)", { lineHeight: "0.92", letterSpacing: "-0.035em" }],
        "display-lg": ["clamp(2.6rem, 6.4vw, 5.8rem)", { lineHeight: "0.96", letterSpacing: "-0.03em" }],
        "display-md": ["clamp(2rem, 4.2vw, 3.6rem)", { lineHeight: "1.02", letterSpacing: "-0.025em" }],
        "display-sm": ["clamp(1.5rem, 2.6vw, 2.25rem)", { lineHeight: "1.1", letterSpacing: "-0.015em" }],
      },
      maxWidth: { prose: "68ch", shell: "1360px" },
      borderRadius: { xl2: "1.25rem", xl3: "1.75rem" },
      keyframes: {
        "orbit-spin": { to: { transform: "rotate(360deg)" } },
        sweep: { "0%": { transform: "translateX(-120%)" }, "100%": { transform: "translateX(220%)" } },
      },
      animation: {
        "orbit-slow": "orbit-spin 38s linear infinite",
        "orbit-med": "orbit-spin 22s linear infinite",
        sweep: "sweep 7s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
