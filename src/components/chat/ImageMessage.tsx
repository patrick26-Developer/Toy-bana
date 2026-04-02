// src/components/chat/ImageMessage.tsx
import { ANIMATION, DIMENSIONS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { formatRelativeTime } from "@/lib/utils";
import type { ReceiptStatus } from "@/types";
import { Image } from "expo-image";
import { Download, X } from "lucide-react-native";
import React, { memo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MessageStatus from "./MessageStatus";

const SCREEN_WIDTH = Dimensions.get("window").width;
const SCREEN_HEIGHT = Dimensions.get("window").height;
const MAX_IMAGE_WIDTH = SCREEN_WIDTH * 0.65;
const MAX_IMAGE_HEIGHT = 280;

interface ImageMessageProps {
  imageUrl: string;
  isMine: boolean;
  createdAt: number | string;
  width?: number;
  height?: number;
  caption?: string;
  receiptStatus?: ReceiptStatus;
  authorName?: string;
}

function ImageMessageComponent({
  imageUrl,
  isMine,
  createdAt,
  width,
  height,
  caption,
  receiptStatus,
  authorName,
}: ImageMessageProps) {
  const { colors, isDark } = useTheme();
  const { language } = useI18n();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const fullscreenOpacity = useRef(new Animated.Value(0)).current;

  const aspectRatio = width && height ? width / height : 4 / 3;
  const displayWidth = Math.min(MAX_IMAGE_WIDTH, SCREEN_WIDTH * 0.65);
  const displayHeight = Math.min(displayWidth / aspectRatio, MAX_IMAGE_HEIGHT);
  const time = formatRelativeTime(createdAt, language);
  const br = DIMENSIONS.borderRadius.bubble;
  const brTail = DIMENSIONS.borderRadius.bubbleTail;

  const openFullscreen = () => {
    setIsFullscreen(true);
    Animated.timing(fullscreenOpacity, {
      toValue: 1,
      duration: ANIMATION.timing.normal,
      useNativeDriver: true,
    }).start();
  };
  const closeFullscreen = () => {
    Animated.timing(fullscreenOpacity, {
      toValue: 0,
      duration: ANIMATION.timing.fast,
      useNativeDriver: true,
    }).start(() => setIsFullscreen(false));
  };
  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      ...ANIMATION.spring.quick,
      useNativeDriver: true,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      ...ANIMATION.spring.snappy,
      useNativeDriver: true,
    }).start();
  };

  const fullscreenWidth = SCREEN_WIDTH;
  const fullscreenHeight = Math.min(
    SCREEN_HEIGHT * 0.8,
    fullscreenWidth / aspectRatio,
  );

  return (
    <>
      <View style={[styles.container, isMine ? styles.mine : styles.other]}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Pressable
            onPress={openFullscreen}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[
              styles.imageWrapper,
              {
                width: displayWidth,
                borderTopLeftRadius: br,
                borderTopRightRadius: br,
                borderBottomRightRadius: isMine ? brTail : br,
                borderBottomLeftRadius: isMine ? br : brTail,
              },
            ]}
          >
            <Image
              source={{ uri: imageUrl }}
              style={{ width: displayWidth, height: displayHeight }}
              contentFit="cover"
              transition={300}
              placeholder={{ thumbhash: undefined }}
              cachePolicy="memory-disk"
              recyclingKey={imageUrl}
            />
            <View style={styles.timeOverlay}>
              <Text style={styles.timeText}>{time}</Text>
              {isMine && receiptStatus && (
                <MessageStatus status={receiptStatus} size={14} />
              )}
            </View>
          </Pressable>
        </Animated.View>

        {caption && (
          <View
            style={[
              styles.captionBubble,
              {
                maxWidth: displayWidth,
                backgroundColor: isMine
                  ? colors.bubbleSent
                  : colors.bubbleReceived,
              },
            ]}
          >
            <Text style={[styles.captionText, { color: colors.textPrimary }]}>
              {caption}
            </Text>
          </View>
        )}
      </View>

      <Modal
        visible={isFullscreen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeFullscreen}
      >
        <Animated.View
          style={[styles.fullscreenContainer, { opacity: fullscreenOpacity }]}
        >
          <View style={styles.fullscreenHeader}>
            <TouchableOpacity
              onPress={closeFullscreen}
              activeOpacity={0.7}
              style={styles.closeButton}
            >
              <X size={22} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
            {authorName && (
              <View style={styles.fullscreenInfo}>
                <Text style={styles.fullscreenAuthor}>{authorName}</Text>
                <Text style={styles.fullscreenTime}>{time}</Text>
              </View>
            )}
            <TouchableOpacity activeOpacity={0.7} style={styles.downloadButton}>
              <Download size={20} color="#FFFFFF" strokeWidth={2} />
            </TouchableOpacity>
          </View>
          <Pressable
            onPress={closeFullscreen}
            style={styles.fullscreenImageWrap}
          >
            <Image
              source={{ uri: imageUrl }}
              style={{ width: fullscreenWidth, height: fullscreenHeight }}
              contentFit="contain"
              transition={200}
            />
          </Pressable>
          {caption && (
            <View style={styles.fullscreenCaption}>
              <Text style={styles.fullscreenCaptionText}>{caption}</Text>
            </View>
          )}
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 2, paddingHorizontal: 12 },
  mine: { alignItems: "flex-end" },
  other: { alignItems: "flex-start" },
  imageWrapper: { overflow: "hidden" },
  timeOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  timeText: { fontSize: 11, fontWeight: "500", color: "#FFFFFF" },
  captionBubble: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 2,
  },
  captionText: { fontSize: 14, lineHeight: 19 },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.96)",
    justifyContent: "center",
  },
  fullscreenHeader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 54,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullscreenInfo: { flex: 1, alignItems: "center" },
  fullscreenAuthor: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
  fullscreenTime: {
    fontSize: 12,
    color: "rgba(255,255,255,0.6)",
    marginTop: 1,
  },
  downloadButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullscreenImageWrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenCaption: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 40,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  fullscreenCaptionText: { fontSize: 15, color: "#FFFFFF", lineHeight: 21 },
});

export default memo(ImageMessageComponent);
