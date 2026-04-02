// src/components/ui/ThemeToggle.tsx
import { COLOR_PALETTES, DIMENSIONS } from "@/constants/theme";
import { type ThemePreference, useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { LinearGradient } from "expo-linear-gradient";
import { Check, Moon, Smartphone, Sun } from "lucide-react-native";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const PREFERENCE_ICONS = {
  light: Sun,
  dark: Moon,
  system: Smartphone,
} as const;

interface ThemeToggleProps {
  variant?: "toggle" | "cycle";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const SIZE_CONFIG = {
  sm: { iconSize: DIMENSIONS.icon.sm, padding: 8, radius: 10 },
  md: { iconSize: DIMENSIONS.icon.md, padding: 10, radius: 12 },
  lg: { iconSize: DIMENSIONS.icon.lg, padding: 12, radius: 14 },
} as const;

function ThemeToggleComponent({
  variant = "toggle",
  size = "md",
  showLabel = false,
}: ThemeToggleProps) {
  const { preference, isDark, colors, toggleTheme, cycleTheme } = useTheme();
  const { t } = useI18n();
  const config = SIZE_CONFIG[size];
  const IconComponent = PREFERENCE_ICONS[preference];
  const handlePress = variant === "cycle" ? cycleTheme : toggleTheme;

  const labels: Record<ThemePreference, string> = {
    light: t.settings.themeLight,
    dark: t.settings.themeDark,
    system: t.settings.themeSystem,
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      style={[
        styles.toggle,
        {
          padding: config.padding,
          borderRadius: config.radius,
          backgroundColor: colors.surfaceHover,
        },
      ]}
    >
      <IconComponent
        size={config.iconSize}
        color={isDark ? colors.textPrimary : colors.textSecondary}
        strokeWidth={2}
      />
      {showLabel && (
        <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>
          {labels[preference]}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function ThemeSegmentedControl() {
  const { preference, setPreference, colors } = useTheme();
  const { t } = useI18n();
  const options: ThemePreference[] = ["light", "dark", "system"];

  const labels: Record<ThemePreference, string> = {
    light: t.settings.themeLight,
    dark: t.settings.themeDark,
    system: t.settings.themeSystem,
  };

  return (
    <View style={[styles.segmented, { backgroundColor: colors.surfaceHover }]}>
      {options.map((option) => {
        const isActive = preference === option;
        const Icon = PREFERENCE_ICONS[option];
        return (
          <TouchableOpacity
            key={option}
            onPress={() => setPreference(option)}
            activeOpacity={0.7}
            style={[
              styles.segmentedItem,
              { backgroundColor: isActive ? colors.surface : "transparent" },
            ]}
          >
            <Icon
              size={15}
              color={isActive ? colors.primary : colors.textTertiary}
              strokeWidth={2}
            />
            <Text
              style={[
                styles.segmentedLabel,
                {
                  color: isActive ? colors.primary : colors.textTertiary,
                  fontWeight: isActive ? "700" : "500",
                },
              ]}
            >
              {labels[option]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function PaletteSelector() {
  const { paletteName, setPalette, colors } = useTheme();
  const { language } = useI18n();
  const palettes = Object.values(COLOR_PALETTES);

  return (
    <View style={styles.paletteRow}>
      {palettes.map((palette) => {
        const isActive = paletteName === palette.id;
        const label = language === "en" ? palette.labelEn : palette.label;
        const hasGradient = !!palette.swatchEnd;

        return (
          <TouchableOpacity
            key={palette.id}
            onPress={() => setPalette(palette.id)}
            activeOpacity={0.7}
            style={styles.paletteItem}
          >
            <View
              style={[
                styles.paletteCircleOuter,
                {
                  borderWidth: isActive ? 3 : 2,
                  borderColor: isActive ? colors.textPrimary : "transparent",
                },
              ]}
            >
              {hasGradient && palette.swatchEnd ? (
                <LinearGradient
                  colors={[palette.swatch, palette.swatchEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.paletteCircleInner,
                    {
                      width: isActive ? 38 : 42,
                      height: isActive ? 38 : 42,
                      borderRadius: isActive ? 19 : 21,
                    },
                  ]}
                >
                  {isActive && (
                    <Check size={18} color="#FFFFFF" strokeWidth={3} />
                  )}
                </LinearGradient>
              ) : (
                <View
                  style={[
                    styles.paletteCircleInner,
                    {
                      backgroundColor: palette.swatch,
                      width: isActive ? 38 : 42,
                      height: isActive ? 38 : 42,
                      borderRadius: isActive ? 19 : 21,
                    },
                  ]}
                >
                  {isActive && (
                    <Check size={18} color="#FFFFFF" strokeWidth={3} />
                  )}
                </View>
              )}
            </View>
            <Text
              style={[
                styles.paletteLabel,
                {
                  color: isActive ? colors.textPrimary : colors.textTertiary,
                  fontWeight: isActive ? "700" : "500",
                },
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: "row", alignItems: "center", gap: 8 },
  toggleLabel: { fontSize: 14, fontWeight: "500" },
  segmented: { flexDirection: "row", borderRadius: 14, padding: 4 },
  segmentedItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 10,
  },
  segmentedLabel: { fontSize: 12 },
  paletteRow: { flexDirection: "row", gap: 16 },
  paletteItem: { alignItems: "center", gap: 8 },
  paletteCircleOuter: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  paletteCircleInner: { alignItems: "center", justifyContent: "center" },
  paletteLabel: { fontSize: 11 },
});

export default memo(ThemeToggleComponent);
