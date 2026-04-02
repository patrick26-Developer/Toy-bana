// src/components/ui/Divider.tsx
import { useTheme } from "@/contexts/ThemeContext";
import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

interface DividerProps {
  text?: string;
  spacing?: "sm" | "md" | "lg";
}

const SPACING_VALUES = { sm: 12, md: 20, lg: 32 } as const;

function DividerComponent({ text, spacing = "md" }: DividerProps) {
  const { colors } = useTheme();
  const marginVertical = SPACING_VALUES[spacing];

  if (!text) {
    return (
      <View
        style={[
          styles.line,
          { backgroundColor: colors.border, marginVertical },
        ]}
      />
    );
  }

  return (
    <View style={[styles.row, { marginVertical }]}>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <Text style={[styles.text, { color: colors.textTertiary }]}>{text}</Text>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flex: 1, height: 1 },
  row: { flexDirection: "row", alignItems: "center" },
  text: { marginHorizontal: 16, fontSize: 14, fontWeight: "500" },
});

export default memo(DividerComponent);
