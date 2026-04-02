// src/app/(auth)/welcome.tsx
import { Button, Divider } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import { router } from "expo-router";
import {
  ArrowRight,
  Globe,
  Lock,
  MessageCircle,
  UserCircle,
  Zap,
} from "lucide-react-native";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function WelcomeScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();

  const FEATURES = [
    {
      id: "secure",
      icon: Lock,
      label: t.auth.welcome.includes("Bienvenue") ? "Sécurisé" : "Secure",
      description: t.auth.welcome.includes("Bienvenue")
        ? "Connexion par code magique, sans mot de passe"
        : "Magic code login, no password needed",
    },
    {
      id: "instant",
      icon: Zap,
      label: t.auth.welcome.includes("Bienvenue") ? "Instantané" : "Instant",
      description: t.auth.welcome.includes("Bienvenue")
        ? "Messages en temps réel, toujours synchronisé"
        : "Real-time messages, always in sync",
    },
    {
      id: "global",
      icon: Globe,
      label: t.auth.welcome.includes("Bienvenue") ? "Universel" : "Universal",
      description: t.auth.welcome.includes("Bienvenue")
        ? "Accessible sur tous vos appareils"
        : "Accessible on all your devices",
    },
  ] as const;

  // Animations
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroTranslateY = useRef(new Animated.Value(40)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const glowScale = useRef(new Animated.Value(0.5)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  const featureAnims = FEATURES.map(() => ({
    opacity: useRef(new Animated.Value(0)).current,
    translateX: useRef(new Animated.Value(-30)).current,
    scale: useRef(new Animated.Value(0.9)).current,
  }));

  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Subtle logo breathing
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoRotate, {
          toValue: 1,
          duration: 6000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(logoRotate, {
          toValue: 0,
          duration: 6000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowScale, {
          toValue: 1.3,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowScale, {
          toValue: 0.8,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // Stagger entrance
    Animated.sequence([
      Animated.parallel([
        Animated.spring(heroTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
        Animated.timing(heroOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          ...ANIMATION.spring.bouncy,
          useNativeDriver: true,
        }),
        Animated.timing(glowOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
      ]),
      Animated.stagger(
        ANIMATION.stagger.normal,
        featureAnims.map((anim) =>
          Animated.parallel([
            Animated.timing(anim.opacity, {
              toValue: 1,
              duration: ANIMATION.timing.normal,
              useNativeDriver: true,
            }),
            Animated.spring(anim.translateX, {
              toValue: 0,
              ...ANIMATION.spring.gentle,
              useNativeDriver: true,
            }),
            Animated.spring(anim.scale, {
              toValue: 1,
              ...ANIMATION.spring.gentle,
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
      Animated.parallel([
        Animated.spring(buttonsTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
        Animated.timing(buttonsOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleGuestLogin = async (): Promise<void> => {
    try {
      await db.auth.signInAsGuest();
    } catch (err) {
      console.error("Guest login error:", err);
    }
  };

  const rotateInterpolation = logoRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["-3deg", "3deg"],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ═══ HERO ═══ */}
      <Animated.View
        style={[
          styles.hero,
          {
            opacity: heroOpacity,
            transform: [{ translateY: heroTranslateY }],
          },
        ]}
      >
        <View style={styles.logoWrap}>
          {/* Glow */}
          <Animated.View
            style={[
              styles.glow,
              {
                backgroundColor: colors.primary,
                opacity: Animated.multiply(
                  glowOpacity,
                  new Animated.Value(isDark ? 0.15 : 0.1),
                ),
                transform: [{ scale: glowScale }],
              },
            ]}
          />

          <Animated.View
            style={{
              transform: [
                { rotate: rotateInterpolation },
                { scale: logoScale },
              ],
            }}
          >
            <View
              style={[
                styles.logoBox,
                {
                  backgroundColor: colors.primary,
                  shadowColor: colors.primary,
                },
              ]}
            >
              <MessageCircle size={48} color="#FFFFFF" strokeWidth={1.5} />
            </View>
          </Animated.View>
        </View>

        <Text style={[styles.appName, { color: colors.textPrimary }]}>
          {t.appName}
        </Text>

        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          {t.appTagline}
        </Text>
      </Animated.View>

      {/* ═══ FEATURES ═══ */}
      <View style={styles.features}>
        {FEATURES.map((feature, index) => {
          const IconComponent = feature.icon;
          const anim = featureAnims[index];

          return (
            <Animated.View
              key={feature.id}
              style={{
                opacity: anim.opacity,
                transform: [
                  { translateX: anim.translateX },
                  { scale: anim.scale },
                ],
              }}
            >
              <View
                style={[
                  styles.featureCard,
                  {
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.04)"
                      : colors.surface,
                    borderColor: isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,0,0,0.04)",
                  },
                ]}
              >
                <View
                  style={[
                    styles.featureIcon,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <IconComponent
                    size={22}
                    color={colors.primary}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.featureText}>
                  <Text
                    style={[styles.featureLabel, { color: colors.textPrimary }]}
                  >
                    {feature.label}
                  </Text>
                  <Text
                    style={[
                      styles.featureDesc,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {feature.description}
                  </Text>
                </View>
              </View>
            </Animated.View>
          );
        })}
      </View>

      {/* ═══ BUTTONS ═══ */}
      <Animated.View
        style={[
          styles.buttons,
          {
            opacity: buttonsOpacity,
            transform: [{ translateY: buttonsTranslateY }],
          },
        ]}
      >
        <Button
          title={
            t.auth.sendCode.includes("code")
              ? "Continuer avec un email"
              : "Continue with email"
          }
          variant="primary"
          size="lg"
          iconRight={ArrowRight}
          onPress={() => router.push("/(auth)/login")}
        />

        <Divider text={t.or} spacing="sm" />

        <Button
          title={
            t.auth.welcome.includes("Bienvenue")
              ? "Explorer sans compte"
              : "Explore without account"
          }
          variant="ghost"
          size="lg"
          icon={UserCircle}
          onPress={handleGuestLogin}
        />

        <Text style={[styles.legal, { color: colors.textTertiary }]}>
          {t.auth.welcome.includes("Bienvenue")
            ? "En continuant, vous acceptez nos "
            : "By continuing, you accept our "}
          <Text style={{ color: colors.primary, fontWeight: "500" }}>
            {t.settings.termsOfService}
          </Text>
          {t.auth.welcome.includes("Bienvenue") ? " et notre " : " and our "}
          <Text style={{ color: colors.primary, fontWeight: "500" }}>
            {t.settings.privacyPolicy}
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 36,
  },
  hero: {
    alignItems: "center",
    paddingTop: 80,
  },
  logoWrap: {
    position: "relative",
    marginBottom: 28,
  },
  glow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -20,
    left: -20,
  },
  logoBox: {
    width: 100,
    height: 100,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontSize: 38,
    fontWeight: "900",
    letterSpacing: -1,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    maxWidth: 280,
  },
  features: {
    gap: 10,
  },
  featureCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 20,
    padding: 16,
    borderWidth: 0.5,
  },
  featureIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
  },
  featureLabel: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  featureDesc: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  buttons: {
    gap: 12,
  },
  legal: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 11,
    lineHeight: 16,
  },
});
