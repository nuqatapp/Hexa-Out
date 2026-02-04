import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#111827",
    textSecondary: "#475569",
    buttonText: "#FFFFFF",
    tabIconDefault: "#94A3B8",
    tabIconSelected: "#2563EB",
    link: "#2563EB",
    primary: "#2563EB",
    primaryDark: "#1D4ED8",
    primaryLight: "#EAF2FF",
    accent: "#F59E0B",
    success: "#10B981",
    error: "#EF4444",
    border: "#E2E8F0",
    backgroundRoot: "#F7FAFF",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#EAF2FF",
    backgroundTertiary: "#E2E8F0",
    surface: "#FFFFFF",
    surfaceSecondary: "#EAF2FF",
    hexCell: "#EAF2FF",
    hexCellStroke: "#BBD7FF",
    tile: "#3B82F6",
    tileStroke: "#2563EB",
    tileHighlight: "#FBBF24",
    arrow: "#FFFFFF",
    arrowBlocked: "rgba(255,255,255,0.7)",
    footerGradientStart: "#2563EB",
    footerGradientEnd: "#3B82F6",
    muted: "#94A3B8",
  },
  dark: {
    text: "#111827",
    textSecondary: "#475569",
    buttonText: "#FFFFFF",
    tabIconDefault: "#94A3B8",
    tabIconSelected: "#2563EB",
    link: "#2563EB",
    primary: "#2563EB",
    primaryDark: "#1D4ED8",
    primaryLight: "#EAF2FF",
    accent: "#F59E0B",
    success: "#10B981",
    error: "#EF4444",
    border: "#E2E8F0",
    backgroundRoot: "#F7FAFF",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#EAF2FF",
    backgroundTertiary: "#E2E8F0",
    surface: "#FFFFFF",
    surfaceSecondary: "#EAF2FF",
    hexCell: "#EAF2FF",
    hexCellStroke: "#BBD7FF",
    tile: "#3B82F6",
    tileStroke: "#2563EB",
    tileHighlight: "#FBBF24",
    arrow: "#FFFFFF",
    arrowBlocked: "rgba(255,255,255,0.7)",
    footerGradientStart: "#2563EB",
    footerGradientEnd: "#3B82F6",
    muted: "#94A3B8",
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
  { fill: "#3B82F6", shadow: "#2563EB" },  // Blue
  { fill: "#8B5CF6", shadow: "#7C3AED" },  // Purple
  { fill: "#EC4899", shadow: "#DB2777" },  // Pink
  { fill: "#F59E0B", shadow: "#D97706" },  // Orange
  { fill: "#10B981", shadow: "#059669" },  // Green
] as const;
