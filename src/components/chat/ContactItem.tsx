// src/components/chat/ContactItem.tsx
import { Avatar } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import * as Haptics from "expo-haptics";
import { ChevronRight, MessageCircle } from "lucide-react-native";
import React, { memo, useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

interface ContactItemProps {
  name: string;
  email?: string;
  bio?: string;
  avatarUrl?: string | null;
  isOnline?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  animationIndex?: number;
  variant?: "default" | "compact" | "selectable";
  isSelected?: boolean;
}

function ContactItemComponent({
  name,
  email,
  bio,
  avatarUrl,
  isOnline = false,
  onPress,
  onLongPress,
  animationIndex = 0,
  variant = "default",
  isSelected = false,
}: ContactItemProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const entryAnim = useRef(new Animated.Value(0)).current;
  const entryX = useRef(new Animated.Value(15)).current;
  const selectAnim = useRef(new Animated.Value(isSelected ? 1 : 0)).current;

  useEffect(() => {
    const delay = animationIndex * ANIMATION.stagger.fast;
    Animated.parallel([
      Animated.timing(entryAnim, {
        toValue: 1,
        duration: ANIMATION.timing.normal,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(entryX, {
        toValue: 0,
        ...ANIMATION.spring.gentle,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animationIndex, entryAnim, entryX]);

  useEffect(() => {
    Animated.spring(selectAnim, {
      toValue: isSelected ? 1 : 0,
      ...ANIMATION.spring.bouncy,
      useNativeDriver: true,
    }).start();
  }, [isSelected, selectAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      ...ANIMATION.spring.quick,
      useNativeDriver: true,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      ...ANIMATION.spring.snappy,
      useNativeDriver: true,
    }).start();
  };
  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.();
  };

  const subtitle = bio || email;
  const isCompact = variant === "compact";

  return (
    <Animated.View
      style={{
        opacity: entryAnim,
        transform: [{ translateX: entryX }, { scale: scaleAnim }],
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={onLongPress ? handleLongPress : undefined}
        delayLongPress={400}
        style={[
          styles.container,
          isCompact && styles.containerCompact,
          { backgroundColor: isSelected ? colors.primarySoft : colors.surface },
        ]}
      >
        {variant === "selectable" && (
          <Animated.View
            style={[
              styles.checkbox,
              {
                backgroundColor: selectAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["transparent", colors.primary],
                }),
                borderColor: selectAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [colors.border, colors.primary],
                }),
                transform: [
                  {
                    scale: selectAnim.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [1, 1.15, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            {isSelected && <Text style={styles.checkmark}>✓</Text>}
          </Animated.View>
        )}

        <Avatar
          name={name}
          imageUrl={avatarUrl}
          size={isCompact ? "md" : "lg"}
          showStatus
          isOnline={isOnline}
        />

        <View style={styles.info}>
          <Text
            style={[
              styles.name,
              isCompact && styles.nameCompact,
              { color: colors.textPrimary },
            ]}
            numberOfLines={1}
          >
            {name}
          </Text>
          {subtitle && !isCompact && (
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}
          {isOnline && !isCompact && (
            <Text style={[styles.onlineText, { color: colors.online }]}>
              {t.conversations.online}
            </Text>
          )}
        </View>

        {variant === "default" && (
          <View style={styles.actionRow}>
            <View
              style={[
                styles.actionButton,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <MessageCircle size={18} color={colors.primary} strokeWidth={2} />
            </View>
            <ChevronRight
              size={16}
              color={colors.textTertiary}
              strokeWidth={2}
            />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  containerCompact: { paddingVertical: 8, gap: 10 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  info: { flex: 1 },
  name: { fontSize: 15.5, fontWeight: "600", letterSpacing: -0.2 },
  nameCompact: { fontSize: 14 },
  subtitle: { fontSize: 13, marginTop: 2, letterSpacing: -0.1 },
  onlineText: { fontSize: 12, fontWeight: "500", marginTop: 1 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(ContactItemComponent);
