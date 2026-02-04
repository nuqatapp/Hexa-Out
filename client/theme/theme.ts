export const theme = {
  colors: {
    bg: "#F7FAFF",
    bg2: "#FFF6FB",
    card: "#FFFFFF",

    text: "#111827",
    text2: "#475569",
    muted: "#94A3B8",

    danger: "#EF4444",

    tileEmptyFill: "#EAF2FF",
    tileEmptyStroke: "#BBD7FF",

    primary: "#2563EB",
    primaryLight: "#EAF2FF",
    primaryText: "#1D4ED8",

    arrows: {
      blue: "#3B82F6",
      purple: "#8B5CF6",
      pink: "#EC4899",
      orange: "#F59E0B",
      green: "#10B981",
    },
  },
  radius: {
    card: 20,
    tile: 14,
    button: 14,
  },
  shadow: {
    card: {
      shadowColor: "#0F172A",
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 3,
    },
    tile: {
      shadowColor: "#0F172A",
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
  },
  typography: {
    h1: { fontSize: 24, fontWeight: "800" as const },
    h2: { fontSize: 18, fontWeight: "800" as const },
    body: { fontSize: 16, fontWeight: "600" as const },
    small: { fontSize: 13, fontWeight: "700" as const },
  },
};

export const TileArrowColors = [
  { fill: "#3B82F6", shadow: "#2563EB" },
  { fill: "#8B5CF6", shadow: "#7C3AED" },
  { fill: "#EC4899", shadow: "#DB2777" },
  { fill: "#F59E0B", shadow: "#D97706" },
  { fill: "#10B981", shadow: "#059669" },
] as const;
