// src/app/(tabs)/_layout.tsx
import { DIMENSIONS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { Tabs } from "expo-router";
import { MessageSquare, Settings, Users } from "lucide-react-native";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: isDark
              ? "rgba(17,17,17,0.97)"
              : "rgba(255,255,255,0.97)",
            borderTopColor: colors.separator,
          },
        ],
        tabBarActiveTintColor: colors.tabBarActive,
        tabBarInactiveTintColor: colors.tabBarInactive,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIconStyle: styles.tabIcon,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.tabs.chats,
          tabBarIcon: ({ color, focused }) => (
            <View>
              <MessageSquare
                size={focused ? 24 : 22}
                color={color}
                strokeWidth={focused ? 2.2 : 1.8}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="contacts"
        options={{
          title: t.tabs.contacts,
          tabBarIcon: ({ color, focused }) => (
            <Users
              size={focused ? 24 : 22}
              color={color}
              strokeWidth={focused ? 2.2 : 1.8}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.tabs.settings,
          tabBarIcon: ({ color, focused }) => (
            <Settings
              size={focused ? 24 : 22}
              color={color}
              strokeWidth={focused ? 2.2 : 1.8}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 0.5,
    height: DIMENSIONS.tabBarHeight,
    paddingBottom: Platform.OS === "ios" ? 28 : 12,
    paddingTop: 8,
    elevation: 0,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  tabIcon: {
    marginBottom: -2,
  },
});
