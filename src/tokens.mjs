/**
 * Single source of truth for Flame design tokens used by all SVG generators.
 * No raw hex colors outside this file.
 * Fixed hue families (zero red, zero pure black/white, zero black shadows).
 */

export const COLORS = {
  // Neutral / violet-tinted surfaces (h ~ 300)
  bg: "#070309",
  side: "#0d0618",
  card: "#130920",
  card2: "#1b0f2e",
  slotA: "#241339",
  slotB: "#10081d",
  borderSubtle: "rgba(244, 234, 223, 0.08)",
  borderCard: "rgba(244, 234, 223, 0.12)",
  borderStrong: "rgba(244, 234, 223, 0.20)",

  // Cream / text (violet-tinted warm cream)
  text: "#f4eadf",
  soft: "#cdc2dc",
  muted: "#a99fbb",

  // Orange flame family (h ~ 40, zero red)
  acc: "#ff5a1f",
  accHi: "#ff8a52",
  accText: "#ff7a45",
  accInk: "#1a0702",
  accDeep: "#8a3614",
  accGlow: "rgba(255, 90, 31, 0.45)",

  // 5-tone orange ramp for contribution city (same hue family)
  city0: "#1b0f2e",
  city1: "#4a2315",
  city2: "#8a3614",
  city3: "#cc4e1b",
  city4: "#ff8a52",

  // True isometric 3-face shading (top = light, left = mid, right = dark)
  cityFaces: [
    { top: "#221338", left: "#180d29", right: "#11081d" },
    { top: "#6e3118", left: "#4d2211", right: "#33160b" },
    { top: "#a6451a", left: "#7d3213", right: "#57220c" },
    { top: "#e06024", left: "#b34817", right: "#82320e" },
    { top: "#ff9a66", left: "#e06c33", right: "#ad4d1f" },
  ],

  // Violet family (h ~ 285)
  violet: "#8f6af0",
  violetHi: "#b49af8",
  violetDeep: "#34127a",
  violetGlow: "rgba(52, 18, 122, 0.85)",

  // Mint family (h ~ 175)
  mint: "#7fc4b4",
  mintDeep: "#2c6b5e",
};

export const ACCENTS = {
  orange: {
    fg: COLORS.accHi,
    bg: "rgba(255, 90, 31, 0.14)",
    border: "rgba(255, 138, 82, 0.48)",
  },
  violet: {
    fg: COLORS.violetHi,
    bg: "rgba(143, 106, 240, 0.14)",
    border: "rgba(143, 106, 240, 0.48)",
  },
  mint: {
    fg: COLORS.mint,
    bg: "rgba(127, 196, 180, 0.14)",
    border: "rgba(127, 196, 180, 0.45)",
  },
  cream: {
    fg: COLORS.text,
    bg: "rgba(244, 234, 223, 0.10)",
    border: "rgba(244, 234, 223, 0.35)",
  },
};

export const FONTS = {
  display: "'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif",
  sans: "'Instrument Sans', 'Segoe UI', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

export const LIMITS = {
  maxSvgBytes: 150 * 1024,
  maxTotalBytes: 1024 * 1024,
};
