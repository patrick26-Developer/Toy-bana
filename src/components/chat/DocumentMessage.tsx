// src/components/chat/DocumentMessage.tsx
import { DIMENSIONS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import {
  formatFileSize,
  formatRelativeTime,
  getDocColor,
  getDocIcon,
  withOpacity,
} from "@/lib/utils";
import type { ReceiptStatus } from "@/types";
import * as WebBrowser from "expo-web-browser";
import { Download } from "lucide-react-native";
import React, { memo, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import MessageStatus from "./MessageStatus";

interface DocumentMessageProps {
  fileName: string;
  fileSize: number;
  mimeType: string;
  downloadUrl: string;
  isMine: boolean;
  createdAt: number | string;
  receiptStatus?: ReceiptStatus;
}

function DocumentMessageComponent({
  fileName,
  fileSize,
  mimeType,
  downloadUrl,
  isMine,
  createdAt,
  receiptStatus,
}: DocumentMessageProps) {
  const { colors, isDark } = useTheme();
  const { language } = useI18n();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const bubbleColor = isMine ? colors.bubbleSent : colors.bubbleReceived;
  const metaColor = isMine
    ? isDark
      ? "#8B949E"
      : "#6B7280"
    : colors.textTertiary;
  const time = formatRelativeTime(createdAt, language);
  const icon = getDocIcon(mimeType);
  const docColor = getDocColor(mimeType);
  const br = DIMENSIONS.borderRadius.bubble;
  const brTail = DIMENSIONS.borderRadius.bubbleTail;

  const handleDownload = async () => {
    try {
      await WebBrowser.openBrowserAsync(downloadUrl);
    } catch {
      /* silent */
    }
  };

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      tension: 120,
      friction: 14,
      useNativeDriver: true,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 120,
      friction: 14,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={[styles.container, isMine ? styles.mine : styles.other]}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPress={handleDownload}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={[
            styles.bubble,
            {
              backgroundColor: bubbleColor,
              borderTopLeftRadius: br,
              borderTopRightRadius: br,
              borderBottomRightRadius: isMine ? brTail : br,
              borderBottomLeftRadius: isMine ? br : brTail,
            },
          ]}
        >
          <View style={styles.row}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: withOpacity(docColor, 0.1) },
              ]}
            >
              <Text style={styles.iconEmoji}>{icon}</Text>
            </View>
            <View style={styles.fileInfo}>
              <Text
                style={[styles.fileName, { color: colors.textPrimary }]}
                numberOfLines={2}
              >
                {fileName}
              </Text>
              <Text style={[styles.fileSize, { color: metaColor }]}>
                {formatFileSize(fileSize, language)}
              </Text>
            </View>
            <View
              style={[
                styles.downloadBtn,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Download size={16} color={colors.primary} strokeWidth={2.5} />
            </View>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.timeText, { color: metaColor }]}>{time}</Text>
            {isMine && receiptStatus && (
              <MessageStatus status={receiptStatus} size={15} />
            )}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 2, paddingHorizontal: 12 },
  mine: { alignItems: "flex-end" },
  other: { alignItems: "flex-start" },
  bubble: { maxWidth: "75%", paddingHorizontal: 10, paddingVertical: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: { fontSize: 24 },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 14, fontWeight: "600" },
  fileSize: { fontSize: 12, marginTop: 2 },
  downloadBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 8,
  },
  timeText: { fontSize: 10 },
});

export default memo(DocumentMessageComponent);
