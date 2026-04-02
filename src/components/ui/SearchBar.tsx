// src/components/ui/SearchBar.tsx
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { withOpacity } from "@/lib/utils";
import { Search, X } from "lucide-react-native";
import React, { memo, useRef, useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from "react-native";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

function SearchBarComponent({
  value,
  onChangeText,
  placeholder,
  autoFocus = false,
}: SearchBarProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const [isFocused, setIsFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const displayPlaceholder = placeholder || t.search;

  const handleFocus = () => {
    setIsFocused(true);
    Animated.parallel([
      Animated.spring(borderAnim, {
        toValue: 1,
        ...ANIMATION.spring.snappy,
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 0.98,
        ...ANIMATION.spring.gentle,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.parallel([
      Animated.spring(borderAnim, {
        toValue: 0,
        ...ANIMATION.spring.gentle,
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        ...ANIMATION.spring.gentle,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["transparent", withOpacity(colors.primary, 0.3)],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ scale: scaleAnim }],
          backgroundColor: isDark
            ? "rgba(255,255,255,0.06)"
            : "rgba(0,0,0,0.035)",
          borderColor,
        },
      ]}
    >
      <Search
        size={18}
        color={isFocused ? colors.primary : colors.textTertiary}
        strokeWidth={2}
        style={styles.searchIcon}
      />

      <TextInput
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            ...Platform.select({ android: { paddingVertical: 0 } }),
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={displayPlaceholder}
        placeholderTextColor={colors.textTertiary}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={handleFocus}
        onBlur={handleBlur}
      />

      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText("")}
          activeOpacity={0.6}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={[
            styles.clearBtn,
            { backgroundColor: withOpacity(colors.textTertiary, 0.2) },
          ]}
        >
          <X size={12} color={colors.textSecondary} strokeWidth={3} />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1.5,
  },
  searchIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, padding: 0 },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(SearchBarComponent);
