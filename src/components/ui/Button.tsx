// src/components/ui/Button.tsx
import { useTheme } from "@/contexts/ThemeContext";
import type { ThemeColors } from "@/types";
import type { LucideIcon } from "lucide-react-native";
import React, { memo, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

const SIZE_CONFIG = {
  sm: { height: 38, px: 16, textSize: 13, iconSize: 16, radius: 12 },
  md: { height: 46, px: 20, textSize: 15, iconSize: 18, radius: 14 },
  lg: { height: 54, px: 24, textSize: 16, iconSize: 20, radius: 16 },
} as const;

function getVariantStyles(variant: ButtonVariant, colors: ThemeColors) {
  switch (variant) {
    case "primary":
      return {
        background: colors.primary,
        textColor: "#FFFFFF",
        borderWidth: 0,
        borderColor: "transparent",
      };
    case "secondary":
      return {
        background: colors.primarySoft,
        textColor: colors.primary,
        borderWidth: 0,
        borderColor: "transparent",
      };
    case "outline":
      return {
        background: "transparent",
        textColor: colors.primary,
        borderWidth: 1.5,
        borderColor: colors.border,
      };
    case "ghost":
      return {
        background: "transparent",
        textColor: colors.textSecondary,
        borderWidth: 0,
        borderColor: "transparent",
      };
    case "danger":
      return {
        background: colors.danger,
        textColor: "#FFFFFF",
        borderWidth: 0,
        borderColor: "transparent",
      };
    default:
      return {
        background: colors.primary,
        textColor: "#FFFFFF",
        borderWidth: 0,
        borderColor: "transparent",
      };
  }
}

function ButtonComponent({
  title,
  onPress,
  variant = "primary",
  size = "md",
  icon: IconLeft,
  iconRight: IconRight,
  loading = false,
  disabled = false,
  fullWidth = true,
}: ButtonProps) {
  const { colors } = useTheme();
  const s = SIZE_CONFIG[size];
  const isDisabled = disabled || loading;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const vs = getVariantStyles(variant, colors);

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      tension: 100,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 80,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }],
        opacity: isDisabled ? 0.5 : 1,
        alignSelf: fullWidth ? "stretch" : "flex-start",
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={isDisabled}
        style={[
          styles.button,
          {
            height: s.height,
            paddingHorizontal: s.px,
            borderRadius: s.radius,
            backgroundColor: vs.background,
            borderWidth: vs.borderWidth,
            borderColor: vs.borderColor,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={vs.textColor} />
        ) : (
          IconLeft && (
            <IconLeft size={s.iconSize} color={vs.textColor} strokeWidth={2} />
          )
        )}
        <Text
          style={[styles.text, { fontSize: s.textSize, color: vs.textColor }]}
        >
          {title}
        </Text>
        {IconRight && !loading && (
          <IconRight size={s.iconSize} color={vs.textColor} strokeWidth={2} />
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  text: { fontWeight: "700", letterSpacing: -0.2 },
});

export default memo(ButtonComponent);
