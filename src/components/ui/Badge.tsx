// src/components/ui/Badge.tsx
import { SEMANTIC_COLORS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import React, { memo, useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";

interface BadgeProps {
  count: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "danger" | "success" | "warning";
  dot?: boolean;
}

const SIZE_STYLES = {
  sm: { minWidth: 16, height: 16, fontSize: 9, px: 4 },
  md: { minWidth: 20, height: 20, fontSize: 11, px: 6 },
  lg: { minWidth: 24, height: 24, fontSize: 13, px: 8 },
} as const;

function BadgeComponent({
  count,
  max = 99,
  size = "md",
  variant = "danger",
  dot = false,
}: BadgeProps) {
  const { colors } = useTheme();
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (count > 0 || dot) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 60,
        friction: 6,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
    }
  }, [count, dot, scaleAnim]);

  if (count === 0 && !dot) return null;

  const variantColors: Record<string, string> = {
    primary: colors.primary,
    danger: SEMANTIC_COLORS.danger,
    success: SEMANTIC_COLORS.unreadBadge,
    warning: SEMANTIC_COLORS.warning,
  };

  const s = SIZE_STYLES[size];
  const bgColor = variantColors[variant] ?? SEMANTIC_COLORS.danger;

  if (dot) {
    return (
      <Animated.View
        style={{
          width: s.height * 0.5,
          height: s.height * 0.5,
          borderRadius: s.height * 0.25,
          backgroundColor: bgColor,
          transform: [{ scale: scaleAnim }],
        }}
      />
    );
  }

  const displayCount = count > max ? `${max}+` : count.toString();

  return (
    <Animated.View
      style={[
        styles.badge,
        {
          backgroundColor: bgColor,
          minWidth: s.minWidth,
          height: s.height,
          paddingHorizontal: s.px,
          borderRadius: s.height / 2,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Text style={[styles.text, { fontSize: s.fontSize }]}>
        {displayCount}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: "center", justifyContent: "center" },
  text: { fontWeight: "700", color: "#FFFFFF" },
});

export default memo(BadgeComponent);
