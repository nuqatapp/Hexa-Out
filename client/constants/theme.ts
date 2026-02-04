import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#1A1A1A",
    textSecondary: "#6B7280",
    buttonText: "#FFFFFF",
    tabIconDefault: "#6B7280",
    tabIconSelected: "#4A90E2",
    link: "#4A90E2",
    primary: "#4A90E2",
    primaryDark: "#2E5C8A",
    accent: "#F5A623",
    success: "#10B981",
    error: "#EF4444",
    border: "#D1D5DB",
    backgroundRoot: "#F8F9FA",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#E8EDF2",
    backgroundTertiary: "#D1D5DB",
    surface: "#FFFFFF",
    surfaceSecondary: "#E8EDF2",
    hexCell: "#E8EDF2",
    hexCellStroke: "#D1D5DB",
    tile: "#4A90E2",
    tileStroke: "#2E5C8A",
    tileHighlight: "#6BA8F0",
    arrow: "#FFFFFF",
    arrowBlocked: "#94A3B8",
  },
  dark: {
    text: "#ECEDEE",
    textSecondary: "#9BA1A6",
    buttonText: "#FFFFFF",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: "#4A90E2",
    link: "#4A90E2",
    primary: "#4A90E2",
    primaryDark: "#2E5C8A",
    accent: "#F5A623",
    success: "#10B981",
    error: "#EF4444",
    border: "#404244",
    backgroundRoot: "#1A1A1A",
    backgroundDefault: "#2A2C2E",
    backgroundSecondary: "#353739",
    backgroundTertiary: "#404244",
    surface: "#2A2C2E",
    surfaceSecondary: "#353739",
    hexCell: "#2A2C2E",
    hexCellStroke: "#404244",
    tile: "#4A90E2",
    tileStroke: "#2E5C8A",
    tileHighlight: "#6BA8F0",
    arrow: "#FFFFFF",
    arrowBlocked: "#6B7280",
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
  arrowSize: 20,
  exitDuration: 250,
  shakeDuration: 150,
};
