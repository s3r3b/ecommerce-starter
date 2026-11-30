import type { ThemeConfig } from "./schema"

export const themeConfig: ThemeConfig = {
  colors: {
    background: "#FFFFFF",
    surface: "#F5F5F5",
    border: "#E5E5E5",
    text: "#111111",
    mutedText: "#525252",
    accent: "#111111",
    accentForeground: "#FFFFFF",
  },
  typography: {
    displayFont: "var(--font-display), sans-serif",
    bodyFont: "var(--font-sans), sans-serif",
    monoFont: "var(--font-mono), monospace",
  },
  layout: {
    containerMaxWidth: "1200px",
    radius: "sm",
    buttonStyle: "sharp",
  },
}
