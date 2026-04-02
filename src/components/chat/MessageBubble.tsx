// src/components/chat/MessageBubble.tsx
import { Avatar } from "@/components/ui";
import { ANIMATION, DIMENSIONS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { formatRelativeTime, withOpacity } from "@/lib/utils";
import type { GroupedReaction, ReceiptStatus, ReplyToData } from "@/types";
import * as Haptics from "expo-haptics";
import { Pencil, Reply, Trash2 } from "lucide-react-native";
import React, { memo, useCallback, useMemo, useRef } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MessageStatus from "./MessageStatus";

interface MessageBubbleProps {
  content: string;
  isMine: boolean;
  authorName: string;
  authorAvatar?: string | null;
  createdAt: number | string;
  isEdited?: boolean;
  isDeleted?: boolean;
  showAuthor?: boolean;
  reactions?: GroupedReaction[];
  onLongPress?: () => void;
  onReply?: () => void;
  onReactionPress?: (emoji: string) => void;
  receiptStatus?: ReceiptStatus;
  replyTo?: ReplyToData | null;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
  isForwarded?: boolean;
}

const SWIPE_THRESHOLD = 60;
const SWIPE_MAX = 80;

function MessageBubbleComponent({
  content,
  isMine,
  authorName,
  authorAvatar,
  createdAt,
  isEdited = false,
  isDeleted = false,
  showAuthor = false,
  reactions = [],
  onLongPress,
  onReply,
  onReactionPress,
  receiptStatus,
  replyTo,
  isFirstInGroup = true,
  isLastInGroup = true,
  isForwarded = false,
}: MessageBubbleProps) {
  const { colors, isDark } = useTheme();
  const { t, language } = useI18n();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const swipeAnim = useRef(new Animated.Value(0)).current;
  const replyIconOpacity = useRef(new Animated.Value(0)).current;
  const hasTriggeredHaptic = useRef(false);

  const bubbleColor = isMine ? colors.bubbleSent : colors.bubbleReceived;
  const textColor = isMine ? colors.bubbleSentText : colors.bubbleReceivedText;
  const metaColor = isMine
    ? isDark
      ? "#8B949E"
      : "#6B7280"
    : colors.textTertiary;
  const time = formatRelativeTime(createdAt, language);

  const br = DIMENSIONS.borderRadius.bubble;
  const brSmall = 6;

  const borderRadiusStyle = useMemo(
    () =>
      isMine
        ? {
            borderTopLeftRadius: br,
            borderTopRightRadius: isFirstInGroup ? br : brSmall,
            borderBottomLeftRadius: br,
            borderBottomRightRadius: isLastInGroup ? brSmall : brSmall,
          }
        : {
            borderTopLeftRadius: isFirstInGroup ? br : brSmall,
            borderTopRightRadius: br,
            borderBottomLeftRadius: isLastInGroup ? brSmall : brSmall,
            borderBottomRightRadius: br,
          },
    [isMine, isFirstInGroup, isLastInGroup, br, brSmall],
  );

  // Stable refs for PanResponder closures
  const isMineRef = useRef(isMine);
  const isDeletedRef = useRef(isDeleted);
  const onReplyRef = useRef(onReply);
  isMineRef.current = isMine;
  isDeletedRef.current = isDeleted;
  onReplyRef.current = onReply;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) => {
          const isHorizontal = Math.abs(gs.dx) > Math.abs(gs.dy);
          const isCorrectDir = isMineRef.current ? gs.dx < -10 : gs.dx > 10;
          return isHorizontal && isCorrectDir && !isDeletedRef.current;
        },
        onPanResponderMove: (_, gs) => {
          const dx = isMineRef.current
            ? Math.max(-SWIPE_MAX, Math.min(0, gs.dx))
            : Math.min(SWIPE_MAX, Math.max(0, gs.dx));
          swipeAnim.setValue(dx);
          const absDx = Math.abs(dx);
          replyIconOpacity.setValue(Math.min(absDx / SWIPE_THRESHOLD, 1));
          if (absDx >= SWIPE_THRESHOLD && !hasTriggeredHaptic.current) {
            hasTriggeredHaptic.current = true;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          } else if (absDx < SWIPE_THRESHOLD) {
            hasTriggeredHaptic.current = false;
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (Math.abs(gs.dx) >= SWIPE_THRESHOLD && onReplyRef.current) {
            onReplyRef.current();
          }
          hasTriggeredHaptic.current = false;
          Animated.spring(swipeAnim, {
            toValue: 0,
            ...ANIMATION.spring.snappy,
            useNativeDriver: true,
          }).start();
          Animated.timing(replyIconOpacity, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        },
      }),
    [swipeAnim, replyIconOpacity],
  );

  const handleLongPress = useCallback(() => {
    if (isDeleted) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onLongPress?.();
  }, [isDeleted, onLongPress]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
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

  return (
    <View
      style={[
        styles.container,
        isMine ? styles.containerMine : styles.containerOther,
        { marginBottom: isLastInGroup ? 8 : 1 },
      ]}
    >
      <Animated.View
        style={[
          styles.replySwipeIcon,
          isMine ? styles.replySwipeIconLeft : styles.replySwipeIconRight,
          {
            opacity: replyIconOpacity,
            transform: [
              {
                scale: replyIconOpacity.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.5, 1],
                }),
              },
            ],
          },
        ]}
      >
        <View
          style={[
            styles.replyIconCircle,
            { backgroundColor: colors.primarySoft },
          ]}
        >
          <Reply size={16} color={colors.primary} strokeWidth={2} />
        </View>
      </Animated.View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          { transform: [{ translateX: swipeAnim }, { scale: scaleAnim }] },
          styles.bubbleRow,
          isMine ? styles.bubbleRowMine : styles.bubbleRowOther,
        ]}
      >
        {!isMine && showAuthor && isFirstInGroup && (
          <View style={styles.avatarWrap}>
            <Avatar name={authorName} imageUrl={authorAvatar} size="sm" />
          </View>
        )}
        {!isMine && showAuthor && !isFirstInGroup && (
          <View style={styles.avatarSpacer} />
        )}

        <Pressable
          onLongPress={handleLongPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          delayLongPress={350}
          style={[
            styles.bubble,
            borderRadiusStyle,
            { backgroundColor: bubbleColor, maxWidth: "78%" },
          ]}
        >
          {!isMine && showAuthor && isFirstInGroup && (
            <Text style={[styles.authorName, { color: colors.primary }]}>
              {authorName}
            </Text>
          )}

          {isForwarded && !isDeleted && (
            <Text
              style={[styles.forwardedLabel, { color: colors.textTertiary }]}
            >
              ↗ {t.chat.forward}
            </Text>
          )}

          {replyTo && !isDeleted && (
            <View
              style={[
                styles.replyContainer,
                {
                  backgroundColor: isMine
                    ? "rgba(0,0,0,0.06)"
                    : colors.surfaceHover,
                  borderLeftColor: colors.primary,
                },
              ]}
            >
              <Text
                style={[styles.replyAuthor, { color: colors.primary }]}
                numberOfLines={1}
              >
                {replyTo.authorName}
              </Text>
              <Text
                style={[styles.replyContent, { color: metaColor }]}
                numberOfLines={2}
              >
                {replyTo.content}
              </Text>
            </View>
          )}

          {isDeleted ? (
            <View style={styles.deletedRow}>
              <Trash2 size={13} color={metaColor} strokeWidth={1.8} />
              <Text style={[styles.deletedText, { color: metaColor }]}>
                {t.conversations.deletedMessage}
              </Text>
            </View>
          ) : (
            <Text style={[styles.messageText, { color: textColor }]}>
              {content}
            </Text>
          )}

          <View style={[styles.metaRow, isMine && styles.metaRowEnd]}>
            {isEdited && !isDeleted && (
              <Pencil size={10} color={metaColor} strokeWidth={1.8} />
            )}
            <Text style={[styles.timeText, { color: metaColor }]}>
              {isEdited && !isDeleted ? `${t.chat.edited} · ` : ""}
              {time}
            </Text>
            {isMine && !isDeleted && receiptStatus && (
              <MessageStatus status={receiptStatus} size={15} />
            )}
          </View>
        </Pressable>
      </Animated.View>

      {reactions.length > 0 && (
        <View
          style={[
            styles.reactionsRow,
            isMine ? styles.reactionsRowMine : styles.reactionsRowOther,
          ]}
        >
          {reactions.map((reaction, index) => (
            <Pressable
              key={`${reaction.emoji}-${index}`}
              onPress={() => onReactionPress?.(reaction.emoji)}
              style={[
                styles.reactionChip,
                {
                  backgroundColor: reaction.hasMyReaction
                    ? colors.primarySoft
                    : colors.surfaceHover,
                  borderWidth: reaction.hasMyReaction ? 1 : 0,
                  borderColor: reaction.hasMyReaction
                    ? withOpacity(colors.primary, 0.25)
                    : "transparent",
                },
              ]}
            >
              <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
              {reaction.count > 1 && (
                <Text
                  style={[styles.reactionCount, { color: colors.textTertiary }]}
                >
                  {reaction.count}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 12, position: "relative" },
  containerMine: { alignItems: "flex-end" },
  containerOther: { alignItems: "flex-start" },
  replySwipeIcon: {
    position: "absolute",
    top: "50%",
    marginTop: -16,
    zIndex: -1,
  },
  replySwipeIconLeft: { left: 16 },
  replySwipeIconRight: { right: 16 },
  replyIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  bubbleRowMine: { flexDirection: "row-reverse" },
  bubbleRowOther: { flexDirection: "row" },
  avatarWrap: { marginBottom: 2 },
  avatarSpacer: { width: 32 },
  bubble: { paddingHorizontal: 12, paddingVertical: 8 },
  authorName: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 2,
    letterSpacing: -0.1,
  },
  forwardedLabel: { fontSize: 11, fontStyle: "italic", marginBottom: 4 },
  replyContainer: {
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  replyAuthor: { fontSize: 12, fontWeight: "700" },
  replyContent: { fontSize: 12, marginTop: 1 },
  messageText: { fontSize: 15, lineHeight: 21, letterSpacing: -0.15 },
  deletedRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  deletedText: { fontSize: 14, fontStyle: "italic" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 3 },
  metaRowEnd: { justifyContent: "flex-end" },
  timeText: { fontSize: 10.5, letterSpacing: 0.1 },
  reactionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: -2,
  },
  reactionsRowMine: { marginRight: 8, justifyContent: "flex-end" },
  reactionsRowOther: { marginLeft: 40 },
  reactionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 12,
  },
  reactionEmoji: { fontSize: 14 },
  reactionCount: { fontSize: 11, fontWeight: "600" },
});

export default memo(MessageBubbleComponent);
