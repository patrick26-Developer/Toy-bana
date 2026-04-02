// src/constants/theme.ts
// ══════════════════════════════════════════════════════════════
// SYSTÈME DE DESIGN — Couleurs de marque exactes
//
// ──────────────────────────────────────────────────────────────
// POURQUOI #00A884 ET PAS #25D366 ?
//   #25D366 = vert logo/icône app store — trop citron, trop vif
//   #00A884 = vert de l'interface réelle de WhatsApp (header,
//             liens, boutons actifs) depuis la refonte 2022.
//   C'est le vert qu'on voit quand on utilise l'app, pas le
//   vert marketing de l'icône.
//
// COULEURS DES BULLES WhatsApp (exactes) :
//   Bulle envoyée clair  : #D9FDD3  (vert menthe très clair)
//   Bulle envoyée sombre : #005C4B  (vert profond)
//   Bulle reçue clair    : #FFFFFF
//   Bulle reçue sombre   : #1F2C34
//
// STATUSBAR :
//   statusBarStyle: "dark"  → icônes NOIRES  → mode CLAIR (fond blanc)
//   statusBarStyle: "light" → icônes BLANCHES → mode SOMBRE (fond noir)
// ══════════════════════════════════════════════════════════════

export type ColorPaletteName = "blue" | "green" | "instagram";

export interface ColorPalette {
  id: ColorPaletteName;
  label: string;
  labelEn: string;
  primary: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  accent: string;
  gradient: [string, string];
  swatch: string;
  swatchEnd?: string;
  // ── Couleurs exactes des bulles, différentes par palette ──
  bubbleSentLight: string; // bulle envoyée en mode clair
  bubbleSentDark: string; // bulle envoyée en mode sombre
  bubbleSentTextLight: string; // texte dans la bulle (clair)
  bubbleSentTextDark: string; // texte dans la bulle (sombre)
}

export const COLOR_PALETTES: Record<ColorPaletteName, ColorPalette> = {
  // ─────────────────────────────────────────────────────────────
  // FACEBOOK / MESSENGER — Bleu exact #1877F2
  // ─────────────────────────────────────────────────────────────
  blue: {
    id: "blue",
    label: "Messenger",
    labelEn: "Messenger",
    swatch: "#1877F2",
    primary: {
      50: "#EBF5FF",
      100: "#D6EBFF",
      200: "#ADD6FF",
      300: "#85C2FF",
      400: "#5CADFF",
      500: "#1877F2", // ← bleu Facebook exact
      600: "#1565D8",
      700: "#1054BE",
      800: "#0B3D8F",
      900: "#062660",
    },
    accent: "#00B2FF", // cyan Messenger
    gradient: ["#1877F2", "#00B2FF"],
    bubbleSentLight: "#E7F3FF", // bulle Messenger bleue douce (clair)
    bubbleSentDark: "#183C6E", // bulle Messenger bleue foncée (sombre)
    bubbleSentTextLight: "#050505",
    bubbleSentTextDark: "#E4E6EB",
  },

  // ─────────────────────────────────────────────────────────────
  // WHATSAPP — Vert UI exact #00A884
  // ─────────────────────────────────────────────────────────────
  green: {
    id: "green",
    label: "WhatsApp",
    labelEn: "WhatsApp",
    swatch: "#00A884",
    primary: {
      50: "#E8F5F2",
      100: "#D0EDE8",
      200: "#A0DBD1",
      300: "#70C9BA",
      400: "#40B7A3",
      500: "#00A884", // ← vrai vert WhatsApp interface (header/boutons)
      600: "#128C7E", // ← vert header iOS WhatsApp classique
      700: "#075E54", // ← vert header Android WhatsApp
      800: "#054D44",
      900: "#033B34",
    },
    accent: "#25D366", // vert vif pour badges/statut/online
    gradient: ["#075E54", "#00A884"],
    // Couleurs exactes des bulles WhatsApp
    bubbleSentLight: "#D9FDD3", // ← vert menthe WhatsApp clair (exact)
    bubbleSentDark: "#005C4B", // ← vert profond WhatsApp sombre (exact)
    bubbleSentTextLight: "#111B21",
    bubbleSentTextDark: "#E9EDEF",
  },

  // ─────────────────────────────────────────────────────────────
  // INSTAGRAM — Gradient officiel 5 stops
  // ─────────────────────────────────────────────────────────────
  instagram: {
    id: "instagram",
    label: "Instagram",
    labelEn: "Instagram",
    swatch: "#E1306C",
    swatchEnd: "#833AB4",
    primary: {
      50: "#FFF0F5",
      100: "#FFE0EB",
      200: "#FFC1D7",
      300: "#FDA4C0",
      400: "#F56DA0",
      500: "#E1306C", // rose Instagram
      600: "#C13584", // rose-violet Instagram
      700: "#833AB4", // violet Instagram
      800: "#5B51D8",
      900: "#405DE6",
    },
    accent: "#FCAF45", // jaune doré Instagram
    gradient: ["#833AB4", "#E1306C"],
    bubbleSentLight: "#FCE4EC",
    bubbleSentDark: "#4A1030",
    bubbleSentTextLight: "#1A0A12",
    bubbleSentTextDark: "#FCE4EC",
  },
} as const;

// ══════════════════════════════════════════════════════════════
// COULEURS SÉMANTIQUES
// ══════════════════════════════════════════════════════════════
export const SEMANTIC_COLORS = {
  success: "#10B981",
  successLight: "#D1FAE5",
  danger: "#EF4444",
  dangerLight: "#FEE2E2",
  warning: "#F59E0B",
  warningLight: "#FEF3C7",
  info: "#3B82F6",
  infoLight: "#DBEAFE",
  online: "#22C55E",
  offline: "#9CA3AF",
  unreadBadge: "#25D366", // vert vif pour les pastilles de non-lus
  receiptRead: "#53BDEB", // bleu double-coche WhatsApp
  receiptUnread: "#8696A0", // gris simple-coche WhatsApp
} as const;

// ══════════════════════════════════════════════════════════════
// INTERFACE DU THÈME NEUTRE
// ══════════════════════════════════════════════════════════════
export interface NeutralTheme {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  surfaceGlass: string;
  glassOpacity: number;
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
  chatBackground: string;
  chatPattern: string;
  bubbleReceived: string;
  bubbleReceivedText: string;
  inputBackground: string;
  headerBackground: string;
  headerBlur: string;
  tabBarBackground: string;
  // "dark"  = icônes NOIRES  → fond clair (mode clair)
  // "light" = icônes BLANCHES → fond sombre (mode sombre)
  statusBarStyle: "light" | "dark";
}

// ══════════════════════════════════════════════════════════════
// MODE CLAIR — statusBarStyle: "dark" = icônes NOIRES ✅
// ══════════════════════════════════════════════════════════════
export const LIGHT_THEME: NeutralTheme = {
  background: "#F8F9FA",
  backgroundSecondary: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceElevated: "#FFFFFF",
  surfaceHover: "#F1F3F5",
  surfaceGlass: "rgba(255, 255, 255, 0.78)",
  glassOpacity: 0.78,
  textPrimary: "#1A1D21",
  textSecondary: "#65676B",
  textTertiary: "#8A8D91",
  textInverse: "#FFFFFF",
  border: "#E4E6EB",
  borderLight: "#F0F2F5",
  separator: "#F0F2F5",
  overlay: "rgba(0, 0, 0, 0.45)",
  skeleton: "#E4E6EB",
  shimmer: "#F0F2F5",
  chatBackground: "#ECE5DD", // fond beige-sable WhatsApp
  chatPattern: "rgba(0,0,0,0.02)",
  bubbleReceived: "#FFFFFF",
  bubbleReceivedText: "#1A1D21",
  inputBackground: "#F0F2F5",
  headerBackground: "#FFFFFF",
  headerBlur: "rgba(255,255,255,0.92)",
  tabBarBackground: "#FFFFFF",
  statusBarStyle: "dark", // ← icônes NOIRES sur fond blanc ✅
};

// ══════════════════════════════════════════════════════════════
// MODE SOMBRE — statusBarStyle: "light" = icônes BLANCHES ✅
// ══════════════════════════════════════════════════════════════
export const DARK_THEME: NeutralTheme = {
  background: "#0A0A0A",
  backgroundSecondary: "#111111",
  surface: "#161616",
  surfaceElevated: "#1C1C1E",
  surfaceHover: "#222222",
  surfaceGlass: "rgba(22, 22, 22, 0.82)",
  glassOpacity: 0.82,
  textPrimary: "#E4E6EB",
  textSecondary: "#B0B3B8",
  textTertiary: "#6B6F76",
  textInverse: "#0A0A0A",
  border: "#2D2D2D",
  borderLight: "#1E1E1E",
  separator: "#1E1E1E",
  overlay: "rgba(0, 0, 0, 0.65)",
  skeleton: "#222222",
  shimmer: "#2D2D2D",
  chatBackground: "#0B141A", // fond bleu-noir WhatsApp dark
  chatPattern: "rgba(255,255,255,0.02)",
  bubbleReceived: "#1F2C34",
  bubbleReceivedText: "#E9EDEF",
  inputBackground: "#1E1E1E",
  headerBackground: "#111111",
  headerBlur: "rgba(17,17,17,0.92)",
  tabBarBackground: "#111111",
  statusBarStyle: "light", // ← icônes BLANCHES sur fond noir ✅
};

// ══════════════════════════════════════════════════════════════
// DIMENSIONS
// ══════════════════════════════════════════════════════════════
export const DIMENSIONS = {
  headerHeight: 56,
  tabBarHeight: 88,
  inputBarHeight: 56,
  statusBarPadding: 50,

  avatar: {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64,
    xxl: 100,
    profile: 120,
  },

  borderRadius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 28,
    full: 9999,
    bubble: 18,
    bubbleTail: 4,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    huge: 48,
  },

  icon: {
    xs: 14,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 28,
    xxl: 32,
  },
} as const;

// ══════════════════════════════════════════════════════════════
// TYPOGRAPHIE
// ══════════════════════════════════════════════════════════════
export const TYPOGRAPHY = {
  size: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 34,
    hero: 42,
  },
  weight: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
    extrabold: "800" as const,
    black: "900" as const,
  },
  lineHeight: {
    tight: 1.15,
    snug: 1.3,
    normal: 1.5,
    relaxed: 1.65,
  },
  letterSpacing: {
    tighter: -0.8,
    tight: -0.4,
    normal: 0,
    wide: 0.4,
    wider: 0.8,
    widest: 1.6,
  },
} as const;

// ══════════════════════════════════════════════════════════════
// ANIMATIONS
// ══════════════════════════════════════════════════════════════
export const ANIMATION = {
  spring: {
    gentle: { tension: 40, friction: 7 },
    bouncy: { tension: 50, friction: 5 },
    stiff: { tension: 80, friction: 10 },
    snappy: { tension: 100, friction: 12 },
    quick: { tension: 120, friction: 14 },
  },
  timing: {
    instant: 80,
    fast: 150,
    normal: 250,
    slow: 400,
    verySlow: 600,
  },
  stagger: {
    fast: 40,
    normal: 70,
    slow: 100,
  },
} as const;

// ══════════════════════════════════════════════════════════════
// GLASS MORPHISM
// ══════════════════════════════════════════════════════════════
export const GLASS = {
  light: {
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  dark: {
    backgroundColor: "rgba(17, 17, 17, 0.78)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
} as const;

// ══════════════════════════════════════════════════════════════
// INSTAGRAM GRADIENT — 5 stops officiels pour <LinearGradient>
// import { INSTAGRAM_GRADIENT } from '@/constants/theme'
// <LinearGradient colors={INSTAGRAM_GRADIENT} start={{x:0,y:1}} end={{x:1,y:0}} />
// ══════════════════════════════════════════════════════════════
export const INSTAGRAM_GRADIENT = [
  "#833AB4", // violet
  "#C13584", // rose foncé
  "#E1306C", // rose-rouge
  "#F56040", // orange
  "#FCAF45", // jaune doré
] as const;
