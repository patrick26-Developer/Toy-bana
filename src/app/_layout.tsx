// src/app/_layout.tsx
// ══════════════════════════════════════════════════════════════
// LAYOUT RACINE — StatusBar corrigée
//
// ── PROBLÈME ──────────────────────────────────────────────────
// Sur Android, expo-status-bar ne définit pas backgroundColor
// par défaut → la barre reste NOIRE peu importe le thème.
// Résultat : en mode clair, fond noir + pas d'icônes visibles.
//
// ── SOLUTION ─────────────────────────────────────────────────
// Android : backgroundColor explicite (blanc clair / noir sombre)
// iOS     : transparent (la barre est une superposition, le fond
//           vient du composant parent, donc automatique)
//
// Règle de lisibilité StatusBar :
//   style="dark"  → icônes NOIRES  → utiliser sur fond CLAIR ✅
//   style="light" → icônes BLANCHES → utiliser sur fond SOMBRE ✅
//
// Le thème envoie déjà la bonne valeur :
//   LIGHT_THEME.statusBarStyle = "dark"   (fond blanc → icônes noires)
//   DARK_THEME.statusBarStyle  = "light"  (fond noir  → icônes blanches)
// ══════════════════════════════════════════════════════════════
import "../../global.css";

import { SplashLoading } from "@/components/ui";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { I18nProvider } from "@/i18n";
import { db } from "@/lib/db";
import { Slot, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { Platform, View } from "react-native";

function AuthGate() {
  const { colors, statusBarStyle, isDark } = useTheme();
  const { isLoading: isAuthLoading, user } = db.useAuth();
  const segments = useSegments();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (showSplash || isAuthLoading) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (user && inAuthGroup) {
      router.replace("/(tabs)" as any);
    } else if (!user && !inAuthGroup) {
      router.replace("/(auth)/welcome" as any);
    }
  }, [user, isAuthLoading, segments, showSplash]);

  // ── Splash : fond coloré (primary) → icônes blanches ──
  if (showSplash || isAuthLoading) {
    return (
      <>
        <StatusBar style="light" backgroundColor="transparent" translucent />
        <SplashLoading />
      </>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar
        // statusBarStyle = "dark" en mode clair  → icônes NOIRES ✅
        // statusBarStyle = "light" en mode sombre → icônes BLANCHES ✅
        style={statusBarStyle}
        backgroundColor={
          // Android seulement : doit être explicite sinon fond noir par défaut
          Platform.OS === "android"
            ? isDark
              ? colors.background // noir → icônes blanches ✅
              : colors.headerBackground // blanc → icônes noires ✅
            : "transparent" // iOS : transparent (superposition)
        }
        translucent={Platform.OS !== "android"}
      />
      <Slot />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthGate />
      </I18nProvider>
    </ThemeProvider>
  );
}
