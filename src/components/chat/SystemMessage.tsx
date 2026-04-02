// src/components/chat/SystemMessage.tsx
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

interface SystemMessageProps {
  content: string;
  metadata?: string | null;
  createdAt: number | string;
}

function SystemMessageComponent({ content, metadata }: SystemMessageProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  let displayText = content;

  // Parse metadata for richer system messages
  if (metadata) {
    try {
      const meta = JSON.parse(metadata) as Record<string, unknown>;
      const action = meta.action as string | undefined;

      switch (action) {
        case "group_created":
          displayText = t.groups.createGroup;
          break;
        case "member_added":
          displayText = t.groups.addMembers;
          break;
        case "member_left":
          displayText = t.groups.leaveGroup;
          break;
        case "group_name_changed":
          displayText = `${t.groups.groupName}: ${meta.name as string}`;
          break;
        case "group_avatar_changed":
          displayText = t.groups.groupInfo;
          break;
        default:
          break;
      }
    } catch {
      // Use raw content if metadata parsing fails
    }
  }

  return (
    <View style={styles.container}>
      <View style={[styles.pill, { backgroundColor: colors.surfaceHover }]}>
        <Text style={[styles.text, { color: colors.textTertiary }]}>
          {displayText}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 40,
  },
  pill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 12 },
  text: { fontSize: 12, fontWeight: "500", textAlign: "center" },
});

export default memo(SystemMessageComponent);
