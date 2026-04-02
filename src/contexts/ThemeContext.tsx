// src/contexts/ThemeContext.tsx
import {
  COLOR_PALETTES,
  DARK_THEME,
  LIGHT_THEME,
  SEMANTIC_COLORS,
  type ColorPalette,
  type ColorPaletteName,
  type NeutralTheme,
} from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primarySoft: string;
  primaryMuted: string;
  accent: string;
  gradient: [string, string];
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  surfaceGlass: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  border: string;
  borderLight: string;
  separator: string;
  overlay: string;
  skeleton: string;
  shimmer: string;
  success: string;
  successLight: string;
  danger: string;
  dangerLight: string;
  warning: string;
  warningLight: string;
  info: string;
  infoLight: string;
  chatBackground: string;
  chatPattern: string;
  bubbleSent: string;
  bubbleSentText: string;
  bubbleReceived: string;
  bubbleReceivedText: string;
  inputBackground: string;
  headerBackground: string;
  headerText: string;
  headerIcon: string;
  headerBorder: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabBarActive: string;
  tabBarInactive: string;
  online: string;
  offline: string;
  unreadBadge: string;
  receiptRead: string;
  receiptUnread: string;
  badge: string;
  badgeText: string;
  glassBg: string;
  glassBorder: string;
}

interface GlassStyle {
  backgroundColor: string;
  borderWidth: number;
  borderColor: string;
}

interface ThemeContextValue {
  preference: ThemePreference;
  theme: ResolvedTheme;
  paletteName: ColorPaletteName;
  palette: ColorPalette;
  colors: ThemeColors;
  isDark: boolean;
  statusBarStyle: "light" | "dark";
  glass: GlassStyle;
  setPreference: (pref: ThemePreference) => void;
  setPalette: (name: ColorPaletteName) => void;
  toggleTheme: () => void;
  cycleTheme: () => void;
}

const THEME_KEY = "@toyebana/theme";
const PALETTE_KEY = "@toyebana/palette";

function buildColors(
  neutral: NeutralTheme,
  palette: ColorPalette,
  isDark: boolean,
): ThemeColors {
  const p = palette.primary;

  return {
    primary: p[500],
    primaryLight: isDark ? p[900] : p[100],
    primaryDark: isDark ? p[300] : p[700],
    primarySoft: isDark ? `${p[500]}15` : `${p[500]}0D`,
    primaryMuted: isDark ? `${p[500]}22` : `${p[500]}12`,
    accent: palette.accent,
    gradient: palette.gradient,
    background: neutral.background,
    backgroundSecondary: neutral.backgroundSecondary,
    surface: neutral.surface,
    surfaceElevated: neutral.surfaceElevated,
    surfaceHover: neutral.surfaceHover,
    surfaceGlass: neutral.surfaceGlass,
    textPrimary: neutral.textPrimary,
    textSecondary: neutral.textSecondary,
    textTertiary: neutral.textTertiary,
    textInverse: neutral.textInverse,
    border: neutral.border,
    borderLight: neutral.borderLight,
    separator: neutral.separator,
    overlay: neutral.overlay,
    skeleton: neutral.skeleton,
    shimmer: neutral.shimmer,
    success: SEMANTIC_COLORS.success,
    successLight: isDark ? "#064E3B" : SEMANTIC_COLORS.successLight,
    danger: SEMANTIC_COLORS.danger,
    dangerLight: isDark ? "#7F1D1D" : SEMANTIC_COLORS.dangerLight,
    warning: SEMANTIC_COLORS.warning,
    warningLight: isDark ? "#78350F" : SEMANTIC_COLORS.warningLight,
    info: SEMANTIC_COLORS.info,
    infoLight: isDark ? "#1E3A8A" : SEMANTIC_COLORS.infoLight,
    chatBackground: neutral.chatBackground,
    chatPattern: neutral.chatPattern,
    bubbleSent: isDark ? p[800] : p[50],
    bubbleSentText: neutral.textPrimary,
    bubbleReceived: neutral.bubbleReceived,
    bubbleReceivedText: neutral.textPrimary,
    inputBackground: neutral.inputBackground,
    headerBackground: neutral.headerBackground,
    headerText: neutral.textPrimary,
    headerIcon: neutral.textSecondary,
    headerBorder: neutral.border,
    tabBarBackground: neutral.tabBarBackground,
    tabBarBorder: neutral.border,
    tabBarActive: p[500],
    tabBarInactive: neutral.textTertiary,
    online: SEMANTIC_COLORS.online,
    offline: SEMANTIC_COLORS.offline,
    unreadBadge: SEMANTIC_COLORS.unreadBadge,
    receiptRead: SEMANTIC_COLORS.receiptRead,
    receiptUnread: SEMANTIC_COLORS.receiptUnread,
    badge: SEMANTIC_COLORS.danger,
    badgeText: "#FFFFFF",
    glassBg: neutral.surfaceGlass,
    glassBorder: isDark
      ? "rgba(255, 255, 255, 0.06)"
      : "rgba(255, 255, 255, 0.3)",
  };
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [paletteName, setPaletteNameState] =
    useState<ColorPaletteName>("green");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(THEME_KEY),
      AsyncStorage.getItem(PALETTE_KEY),
    ])
      .then(([savedTheme, savedPalette]) => {
        if (
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
        ) {
          setPreferenceState(savedTheme);
        }
        if (savedPalette && savedPalette in COLOR_PALETTES) {
          setPaletteNameState(savedPalette as ColorPaletteName);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const theme: ResolvedTheme = useMemo(() => {
    if (preference === "system") {
      return systemColorScheme === "dark" ? "dark" : "light";
    }
    return preference;
  }, [preference, systemColorScheme]);

  const isDark = theme === "dark";
  const palette = COLOR_PALETTES[paletteName];
  const neutral = isDark ? DARK_THEME : LIGHT_THEME;
  const colors = useMemo(
    () => buildColors(neutral, palette, isDark),
    [neutral, palette, isDark],
  );
  const statusBarStyle = neutral.statusBarStyle;

  const glass: GlassStyle = isDark
    ? {
        backgroundColor: "rgba(17, 17, 17, 0.78)",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.08)",
      }
    : {
        backgroundColor: "rgba(255, 255, 255, 0.72)",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.25)",
      };

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(THEME_KEY, pref).catch(() => {});
  }, []);

  const setPalette = useCallback((name: ColorPaletteName) => {
    setPaletteNameState(name);
    AsyncStorage.setItem(PALETTE_KEY, name).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setPreference(isDark ? "light" : "dark");
  }, [isDark, setPreference]);

  const cycleTheme = useCallback(() => {
    const cycle: Record<ThemePreference, ThemePreference> = {
      light: "dark",
      dark: "system",
      system: "light",
    };
    setPreference(cycle[preference]);
  }, [preference, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      theme,
      paletteName,
      palette,
      colors,
      isDark,
      statusBarStyle,
      glass,
      setPreference,
      setPalette,
      toggleTheme,
      cycleTheme,
    }),
    [
      preference,
      theme,
      paletteName,
      palette,
      colors,
      isDark,
      statusBarStyle,
      glass,
      setPreference,
      setPalette,
      toggleTheme,
      cycleTheme,
    ],
  );

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme() must be used within <ThemeProvider>");
  }
  return context;
}
