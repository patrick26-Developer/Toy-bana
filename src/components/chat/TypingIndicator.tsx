// src/components/chat/TypingIndicator.tsx
import { useTheme } from "@/contexts/ThemeContext";
import React, { memo, useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

interface TypingIndicatorProps {
  typingText: string | null;
}

function TypingIndicatorComponent({ typingText }: TypingIndicatorProps) {
  const { colors } = useTheme();
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!typingText) {
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
      animRef.current?.stop();
      animRef.current = null;
      return;
    }

    Animated.timing(containerOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    const dots = [dot1, dot2, dot3];
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 350,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    animRef.current = Animated.parallel(animations);
    animRef.current.start();

    return () => {
      animRef.current?.stop();
      animRef.current = null;
    };
  }, [typingText, containerOpacity, dot1, dot2, dot3]);

  if (!typingText) return null;

  const dots = [dot1, dot2, dot3];

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      <View style={styles.dotsRow}>
        {dots.map((dot, i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: colors.primary,
                opacity: dot,
                transform: [
                  {
                    scale: dot.interpolate({
                      inputRange: [0.3, 1],
                      outputRange: [0.8, 1.2],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.text, { color: colors.textTertiary }]}>
        {typingText}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  dotsRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  text: { fontSize: 12, fontWeight: "500" },
});

export default memo(TypingIndicatorComponent);
