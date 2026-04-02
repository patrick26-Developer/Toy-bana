// src/components/ui/Input.tsx
import { DIMENSIONS, TYPOGRAPHY } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { AlertCircle, Eye, EyeOff, type LucideIcon } from "lucide-react-native";
import React, { forwardRef, memo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";

interface InputProps extends Omit<TextInputProps, "style"> {
  label?: string;
  icon?: LucideIcon;
  error?: string;
  hint?: string;
  isPassword?: boolean;
}

const InputComponent = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      icon: IconComponent,
      error,
      hint,
      isPassword = false,
      ...textInputProps
    },
    ref,
  ) => {
    const { colors, isDark } = useTheme();
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const borderColor = error
      ? colors.danger
      : isFocused
        ? colors.primary
        : colors.border;

    return (
      <View style={styles.wrapper}>
        {label && (
          <Text
            style={[
              styles.label,
              { color: isFocused ? colors.primary : colors.textPrimary },
            ]}
          >
            {label}
          </Text>
        )}

        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: isDark
                ? "rgba(255,255,255,0.04)"
                : colors.surface,
              borderColor,
            },
          ]}
        >
          {IconComponent && (
            <IconComponent
              size={20}
              color={isFocused ? colors.primary : colors.textTertiary}
              strokeWidth={2}
              style={styles.inputIcon}
            />
          )}

          <TextInput
            ref={ref}
            style={[styles.input, { color: colors.textPrimary }]}
            placeholderTextColor={colors.textTertiary}
            secureTextEntry={isPassword && !isPasswordVisible}
            onFocus={(e) => {
              setIsFocused(true);
              textInputProps.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              textInputProps.onBlur?.(e);
            }}
            {...textInputProps}
          />

          {isPassword && (
            <TouchableOpacity
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {isPasswordVisible ? (
                <EyeOff size={20} color={colors.textTertiary} />
              ) : (
                <Eye size={20} color={colors.textTertiary} />
              )}
            </TouchableOpacity>
          )}
        </View>

        {error && (
          <View style={styles.errorRow}>
            <AlertCircle size={14} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {error}
            </Text>
          </View>
        )}

        {hint && !error && (
          <Text style={[styles.hintText, { color: colors.textTertiary }]}>
            {hint}
          </Text>
        )}
      </View>
    );
  },
);

InputComponent.displayName = "Input";

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { marginBottom: 6, fontSize: TYPOGRAPHY.size.sm, fontWeight: "600" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: DIMENSIONS.borderRadius.lg,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1.5,
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: TYPOGRAPHY.size.base, padding: 0 },
  errorRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  errorText: { fontSize: TYPOGRAPHY.size.xs, fontWeight: "500" },
  hintText: { marginTop: 6, fontSize: TYPOGRAPHY.size.xs },
});

export default memo(InputComponent);
