// src/app/(auth)/_layout.tsx
import { useTheme } from "@/contexts/ThemeContext";
import { Stack } from "expo-router";

export default function AuthLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        animationDuration: 250,
        contentStyle: {
          backgroundColor: colors.background,
        },
        gestureEnabled: true,
        gestureDirection: "horizontal",
      }}
    />
  );
}
