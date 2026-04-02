// src/app/(auth)/login.tsx
import { Button, Input } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function LoginScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useRef(new Animated.Value(25)).current;
  const formOpacity = useRef(new Animated.Value(0)).current;
  const formTranslateY = useRef(new Animated.Value(25)).current;
  const iconScale = useRef(new Animated.Value(0.5)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(ANIMATION.stagger.normal, [
      Animated.parallel([
        Animated.spring(iconScale, {
          toValue: 1,
          ...ANIMATION.spring.bouncy,
          useNativeDriver: true,
        }),
        Animated.timing(iconRotate, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(headerOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.normal,
          useNativeDriver: true,
        }),
        Animated.spring(headerTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(formOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.normal,
          useNativeDriver: true,
        }),
        Animated.spring(formTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const isValidEmail = (v: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleSendCode = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError(t.auth.invalidEmail);
      return;
    }
    if (!isValidEmail(trimmed)) {
      setError(t.auth.invalidEmail);
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      await db.auth.sendMagicCode({ email: trimmed });
      router.push({
        pathname: "/(auth)/verify" as any,
        params: { email: trimmed },
      });
    } catch (err: any) {
      setError(err?.body?.message || t.errors.unknown);
    } finally {
      setIsLoading(false);
    }
  };

  const iconRotateInterp = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["-15deg", "0deg"],
  });

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back */}
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={colors.textSecondary} strokeWidth={2} />
          <Text style={[styles.backText, { color: colors.textSecondary }]}>
            {t.back}
          </Text>
        </TouchableOpacity>

        <View style={styles.centerContent}>
          {/* Icon */}
          <Animated.View
            style={[
              styles.iconWrap,
              {
                transform: [{ scale: iconScale }, { rotate: iconRotateInterp }],
              },
            ]}
          >
            <View
              style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}
            >
              <Mail size={28} color={colors.primary} strokeWidth={1.8} />
            </View>
          </Animated.View>

          {/* Header */}
          <Animated.View
            style={[
              styles.headerWrap,
              {
                opacity: headerOpacity,
                transform: [{ translateY: headerTranslateY }],
              },
            ]}
          >
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t.auth.emailLabel}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t.auth.codeHint}
            </Text>
          </Animated.View>

          {/* Form */}
          <Animated.View
            style={{
              opacity: formOpacity,
              transform: [{ translateY: formTranslateY }],
            }}
          >
            <Input
              ref={inputRef}
              label={t.auth.emailLabel}
              placeholder={t.auth.emailPlaceholder}
              icon={Mail}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError("");
              }}
              error={error}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={handleSendCode}
              autoFocus
            />

            <View style={styles.submitBtn}>
              <Button
                title={t.auth.sendCode}
                variant="primary"
                size="lg"
                iconRight={ArrowRight}
                onPress={handleSendCode}
                loading={isLoading}
                disabled={!email.trim()}
              />
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flex: 1, paddingHorizontal: 24 },
  backBtn: {
    marginTop: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    padding: 4,
    borderRadius: 10,
  },
  backText: { fontSize: 15, fontWeight: "500" },
  centerContent: { flex: 1, justifyContent: "center", paddingBottom: 80 },
  iconWrap: { alignSelf: "flex-start", marginBottom: 24 },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerWrap: { marginBottom: 32 },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: { fontSize: 15, lineHeight: 22 },
  submitBtn: { marginTop: 8 },
});
