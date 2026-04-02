// src/components/ui/ProgressBar.tsx
import { useTheme } from "@/contexts/ThemeContext";
import React, { memo, useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

interface ProgressBarProps {
  progress: number;
  height?: number;
  color?: string;
}

function ProgressBarComponent({
  progress,
  height = 4,
  color,
}: ProgressBarProps) {
  const { colors } = useTheme();
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progress, animatedWidth]);

  if (progress <= 0) return null;

  return (
    <View
      style={[styles.track, { height, backgroundColor: colors.borderLight }]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            height,
            backgroundColor: color || colors.primary,
            width: animatedWidth.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", overflow: "hidden", borderRadius: 9999 },
  fill: { borderRadius: 9999 },
});

export default memo(ProgressBarComponent);
