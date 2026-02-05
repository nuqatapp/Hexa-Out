import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#FFFFFF",
    textSecondary: "#94A3B8",
    buttonText: "#FFFFFF",
    tabIconDefault: "#64748B",
    tabIconSelected: "#22D3EE",
    link: "#22D3EE",
    primary: "#22D3EE",
    primaryDark: "#0891B2",
    primaryLight: "#164E63",
    accent: "#FB923C",
    accentDark: "#EA580C",
    success: "#10B981",
    error: "#EF4444",
    border: "rgba(34, 211, 238, 0.3)",
    backgroundRoot: "#0F172A",
    backgroundDefault: "#0F172A",
    backgroundSecondary: "#1E293B",
    backgroundTertiary: "#334155",
    surface: "rgba(30, 41, 59, 0.8)",
    surfaceSecondary: "rgba(51, 65, 85, 0.6)",
    hexCell: "rgba(34, 211, 238, 0.1)",
    hexCellStroke: "rgba(34, 211, 238, 0.3)",
    tile: "#22D3EE",
    tileStroke: "#0891B2",
    tileHighlight: "#FB923C",
    arrow: "#FFFFFF",
    arrowBlocked: "rgba(255,255,255,0.7)",
    footerGradientStart: "#0891B2",
    footerGradientEnd: "#22D3EE",
    muted: "#64748B",
    glow: "#22D3EE",
    glowOrange: "#FB923C",
  },
  dark: {
    text: "#FFFFFF",
    textSecondary: "#94A3B8",
    buttonText: "#FFFFFF",
    tabIconDefault: "#64748B",
    tabIconSelected: "#22D3EE",
    link: "#22D3EE",
    primary: "#22D3EE",
    primaryDark: "#0891B2",
    primaryLight: "#164E63",
    accent: "#FB923C",
    accentDark: "#EA580C",
    success: "#10B981",
    error: "#EF4444",
    border: "rgba(34, 211, 238, 0.3)",
    backgroundRoot: "#0F172A",
    backgroundDefault: "#0F172A",
    backgroundSecondary: "#1E293B",
    backgroundTertiary: "#334155",
    surface: "rgba(30, 41, 59, 0.8)",
    surfaceSecondary: "rgba(51, 65, 85, 0.6)",
    hexCell: "rgba(34, 211, 238, 0.1)",
    hexCellStroke: "rgba(34, 211, 238, 0.3)",
    tile: "#22D3EE",
    tileStroke: "#0891B2",
    tileHighlight: "#FB923C",
    arrow: "#FFFFFF",
    arrowBlocked: "rgba(255,255,255,0.7)",
    footerGradientStart: "#0891B2",
    footerGradientEnd: "#22D3EE",
    muted: "#64748B",
    glow: "#22D3EE",
    glowOrange: "#FB923C",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  "2xl": 40,
  "3xl": 50,
  full: 9999,
};

export const Typography = {
  headline: {
    fontSize: 36,
    lineHeight: 44,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700" as const,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600" as const,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 26,
    fontFamily: "Poppins_500Medium",
    fontWeight: "500" as const,
  },
  h1: {
    fontSize: 32,
    lineHeight: 40,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700" as const,
  },
  h2: {
    fontSize: 28,
    lineHeight: 36,
    fontFamily: "Poppins_700Bold",
    fontWeight: "700" as const,
  },
  h3: {
    fontSize: 24,
    lineHeight: 32,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600" as const,
  },
  h4: {
    fontSize: 20,
    lineHeight: 28,
    fontFamily: "Poppins_600SemiBold",
    fontWeight: "600" as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: "Poppins_400Regular",
    fontWeight: "400" as const,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Poppins_400Regular",
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: "Poppins_400Regular",
    fontWeight: "400" as const,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: "Poppins_500Medium",
    fontWeight: "500" as const,
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: "Poppins_400Regular",
    fontWeight: "400" as const,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

export const GameSizes = {
  hexSize: 40,
  tileSize: 35,
  arrowSize: 18,
  exitDuration: 250,
  shakeDuration: 150,
};

export const TileColors = [
  { fill: "#22D3EE", shadow: "#0891B2" },  // Cyan
  { fill: "#A855F7", shadow: "#7C3AED" },  // Purple
  { fill: "#FB923C", shadow: "#EA580C" },  // Orange
  { fill: "#F472B6", shadow: "#DB2777" },  // Pink
  { fill: "#34D399", shadow: "#059669" },  // Green
] as const;
