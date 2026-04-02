// src/components/chat/ReplyPreview.tsx
import { useTheme } from "@/contexts/ThemeContext";
import type { ReplyToData } from "@/types";
import { X } from "lucide-react-native";
import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface ReplyPreviewProps {
  replyTo: ReplyToData;
  onCancel: () => void;
}

function ReplyPreviewComponent({ replyTo, onCancel }: ReplyPreviewProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceHover,
          borderLeftColor: colors.primary,
        },
      ]}
    >
      <View style={styles.content}>
        <Text
          style={[styles.author, { color: colors.primary }]}
          numberOfLines={1}
        >
          {replyTo.authorName}
        </Text>
        <Text
          style={[styles.text, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {replyTo.content}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onCancel}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <X size={18} color={colors.textTertiary} strokeWidth={2} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderLeftWidth: 3,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 8,
  },
  content: { flex: 1 },
  author: { fontSize: 13, fontWeight: "700" },
  text: { fontSize: 13, marginTop: 1 },
});

export default memo(ReplyPreviewComponent);
