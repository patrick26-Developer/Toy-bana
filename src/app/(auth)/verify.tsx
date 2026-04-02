// src/app/(auth)/verify.tsx
import { Button } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const CODE_LENGTH = 6;
const RESEND_DELAY = 60;

export default function VerifyScreen() {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_DELAY);
  const [isResending, setIsResending] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerTranslateY = useRef(new Animated.Value(20)).current;
  const codeOpacity = useRef(new Animated.Value(0)).current;
  const codeTranslateY = useRef(new Animated.Value(20)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.5)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  const digitScales = useRef(
    Array.from({ length: CODE_LENGTH }, () => new Animated.Value(1)),
  ).current;

  useEffect(() => {
    Animated.stagger(ANIMATION.stagger.normal, [
      Animated.parallel([
        Animated.spring(iconScale, {
          toValue: 1,
          ...ANIMATION.spring.bouncy,
          useNativeDriver: true,
        }),
        Animated.timing(headerOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
        Animated.spring(headerTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(codeOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.slow,
          useNativeDriver: true,
        }),
        Animated.spring(codeTranslateY, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => setResendTimer((p) => p - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  useEffect(() => {
    if (code.length === CODE_LENGTH) handleVerify();
  }, [code]);

  const animateDigit = (index: number) => {
    Animated.sequence([
      Animated.timing(digitScales[index], {
        toValue: 1.15,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(digitScales[index], {
        toValue: 1,
        ...ANIMATION.spring.snappy,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 12,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -12,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 10,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -10,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 40,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleVerify = async () => {
    if (code.length !== CODE_LENGTH) {
      setError(t.auth.invalidCode);
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      await db.auth.signInWithMagicCode({ email: email || "", code });
      Animated.parallel([
        Animated.spring(successScale, {
          toValue: 1,
          ...ANIMATION.spring.bouncy,
          useNativeDriver: true,
        }),
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: ANIMATION.timing.fast,
          useNativeDriver: true,
        }),
      ]).start();
    } catch {
      setError(t.auth.invalidCode);
      setCode("");
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || isResending) return;
    setIsResending(true);
    setError("");
    try {
      await db.auth.sendMagicCode({ email: email || "" });
      setResendTimer(RESEND_DELAY);
    } catch {
      setError(t.errors.unknown);
    } finally {
      setIsResending(false);
    }
  };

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
          <Animated.View
            style={{
              opacity: headerOpacity,
              transform: [{ translateY: headerTranslateY }],
            }}
          >
            <Animated.View
              style={[styles.iconWrap, { transform: [{ scale: iconScale }] }]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.primarySoft },
                ]}
              >
                <KeyRound size={28} color={colors.primary} strokeWidth={1.8} />
              </View>
            </Animated.View>

            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t.auth.codeLabel}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t.auth.codeHint}{" "}
              <Text style={{ fontWeight: "700", color: colors.textPrimary }}>
                {email}
              </Text>
            </Text>
          </Animated.View>

          <Animated.View
            style={{
              opacity: codeOpacity,
              transform: [
                { translateY: codeTranslateY },
                { translateX: shakeAnim },
              ],
            }}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => inputRef.current?.focus()}
              style={styles.codeWrap}
            >
              <View style={styles.codeRow}>
                {Array.from({ length: CODE_LENGTH }).map((_, index) => {
                  const digit = code[index] || "";
                  const isCurrent = index === code.length;
                  const isFilled = digit !== "";

                  return (
                    <Animated.View
                      key={index}
                      style={[
                        styles.digitBox,
                        {
                          backgroundColor: isFilled
                            ? colors.primarySoft
                            : isDark
                              ? "rgba(255,255,255,0.04)"
                              : "rgba(255,255,255,0.8)",
                          borderColor: error
                            ? colors.danger
                            : isCurrent
                              ? colors.primary
                              : isFilled
                                ? colors.primary
                                : colors.border,
                          transform: [{ scale: digitScales[index] }],
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.digitText,
                          {
                            color: isFilled
                              ? colors.primary
                              : colors.textTertiary,
                          },
                        ]}
                      >
                        {digit || (isCurrent ? "│" : "")}
                      </Text>
                    </Animated.View>
                  );
                })}
              </View>

              <TextInput
                ref={inputRef}
                value={code}
                onChangeText={(text) => {
                  const digits = text.replace(/[^0-9]/g, "");
                  if (digits.length <= CODE_LENGTH) {
                    if (digits.length > code.length)
                      animateDigit(digits.length - 1);
                    setCode(digits);
                    if (error) setError("");
                  }
                }}
                keyboardType="number-pad"
                maxLength={CODE_LENGTH}
                autoFocus
                style={styles.hiddenInput}
              />
            </TouchableOpacity>

            {error ? (
              <View
                style={[
                  styles.errorBanner,
                  { backgroundColor: colors.dangerLight },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Button
              title={t.auth.verifyCode}
              variant="primary"
              size="lg"
              icon={CheckCircle2}
              onPress={handleVerify}
              loading={isLoading}
              disabled={code.length !== CODE_LENGTH}
            />

            <TouchableOpacity
              onPress={handleResend}
              activeOpacity={0.7}
              disabled={resendTimer > 0}
              style={styles.resendBtn}
            >
              <RefreshCw
                size={16}
                color={resendTimer > 0 ? colors.textTertiary : colors.primary}
                strokeWidth={2}
              />
              <Text
                style={[
                  styles.resendText,
                  {
                    color:
                      resendTimer > 0 ? colors.textTertiary : colors.primary,
                  },
                ]}
              >
                {resendTimer > 0
                  ? `${t.auth.resendIn} ${resendTimer}s`
                  : t.auth.resendCode}
              </Text>
            </TouchableOpacity>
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
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 32 },
  codeWrap: { marginBottom: 20 },
  codeRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  digitBox: {
    flex: 1,
    height: 60,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  digitText: { fontSize: 26, fontWeight: "700" },
  hiddenInput: { position: "absolute", opacity: 0, height: 0, width: 0 },
  errorBanner: {
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", textAlign: "center" },
  resendBtn: {
    marginTop: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  resendText: { fontSize: 14, fontWeight: "600" },
});
