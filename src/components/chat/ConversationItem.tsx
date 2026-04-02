// src/components/chat/ConversationItem.tsx
import { Avatar, Badge } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import {
  formatRelativeTime,
  getMessagePreview,
  withOpacity,
} from "@/lib/utils";
import type { ConversationListItem } from "@/types";
import * as Haptics from "expo-haptics";
import { Pin, Users, VolumeX } from "lucide-react-native";
import React, { memo, useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

interface ConversationItemProps {
  conversation: ConversationListItem;
  onPress: () => void;
  onLongPress?: () => void;
  animationIndex?: number;
}

function ConversationItemComponent({
  conversation,
  onPress,
  onLongPress,
  animationIndex = 0,
}: ConversationItemProps) {
  const { colors, isDark } = useTheme();
  const { t, language } = useI18n();

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const entryAnim = useRef(new Animated.Value(0)).current;
  const entryTranslate = useRef(new Animated.Value(20)).current;

  const {
    id: conversationId,
    displayName,
    displayAvatar,
    lastMessageContent,
    lastMessageAuthor,
    lastMessageAt,
    lastMessageType,
    isGroup,
    memberCount,
    isPinned,
    isMuted,
    unreadCount,
    otherMembers,
  } = conversation;

  const isOnline = !isGroup && (otherMembers[0]?.user?.isOnline ?? false);
  const hasUnread = unreadCount > 0;

  useEffect(() => {
    const delay = animationIndex * ANIMATION.stagger.fast;
    Animated.parallel([
      Animated.timing(entryAnim, {
        toValue: 1,
        duration: ANIMATION.timing.normal,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(entryTranslate, {
        toValue: 0,
        ...ANIMATION.spring.gentle,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [animationIndex, entryAnim, entryTranslate]);

  const messagePreview = lastMessageContent
    ? lastMessageType && lastMessageType !== "text"
      ? getMessagePreview(lastMessageType, lastMessageContent, language)
      : isGroup && lastMessageAuthor
        ? `${lastMessageAuthor}: ${lastMessageContent}`
        : lastMessageContent
    : t.chat.noMessages;

  const timeLabel = lastMessageAt
    ? formatRelativeTime(lastMessageAt, language)
    : "";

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
  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.();
  };

  return (
    <Animated.View
      style={{
        opacity: entryAnim,
        transform: [{ translateY: entryTranslate }, { scale: scaleAnim }],
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={onLongPress ? handleLongPress : undefined}
        delayLongPress={400}
        style={[
          styles.container,
          {
            backgroundColor: isPinned
              ? isDark
                ? "rgba(255,255,255,0.02)"
                : "rgba(0,0,0,0.015)"
              : colors.surface,
          },
        ]}
      >
        {isPinned && (
          <View
            style={[
              styles.pinStrip,
              { backgroundColor: withOpacity(colors.primary, 0.1) },
            ]}
          />
        )}

        <Avatar
          name={displayName}
          imageUrl={displayAvatar}
          size="lg"
          showStatus={!isGroup}
          isOnline={isOnline}
        />

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.nameRow}>
              <Text
                style={[
                  styles.name,
                  {
                    color: colors.textPrimary,
                    fontWeight: hasUnread ? "700" : "600",
                  },
                ]}
                numberOfLines={1}
              >
                {displayName}
              </Text>
              {isPinned && (
                <Pin
                  size={12}
                  color={colors.textTertiary}
                  strokeWidth={2}
                  style={styles.pinIcon}
                />
              )}
              {isMuted && (
                <VolumeX
                  size={13}
                  color={colors.textTertiary}
                  strokeWidth={2}
                  style={styles.muteIcon}
                />
              )}
              {isGroup && (
                <View
                  style={[
                    styles.groupBadge,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Users size={9} color={colors.primary} strokeWidth={2.5} />
                  <Text style={[styles.groupCount, { color: colors.primary }]}>
                    {memberCount}
                  </Text>
                </View>
              )}
            </View>
            {timeLabel ? (
              <Text
                style={[
                  styles.time,
                  {
                    color: hasUnread ? colors.unreadBadge : colors.textTertiary,
                    fontWeight: hasUnread ? "600" : "400",
                  },
                ]}
              >
                {timeLabel}
              </Text>
            ) : null}
          </View>

          <View style={styles.bottomRow}>
            <Text
              style={[
                styles.preview,
                {
                  color: hasUnread ? colors.textPrimary : colors.textSecondary,
                  fontWeight: hasUnread ? "500" : "400",
                },
              ]}
              numberOfLines={1}
            >
              {messagePreview}
            </Text>
            {hasUnread && (
              <View style={styles.badgeWrap}>
                <Badge
                  count={unreadCount}
                  variant={isMuted ? "primary" : "success"}
                  size="sm"
                />
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: "relative",
    overflow: "hidden",
  },
  pinStrip: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  content: { flex: 1 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  nameRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
  },
  name: { fontSize: 15.5, letterSpacing: -0.2, flexShrink: 1 },
  pinIcon: { marginLeft: 4, transform: [{ rotate: "45deg" }] },
  muteIcon: { marginLeft: 3 },
  groupBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginLeft: 6,
  },
  groupCount: { fontSize: 10, fontWeight: "700" },
  time: { fontSize: 12, letterSpacing: 0.1 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  preview: { flex: 1, fontSize: 13.5, letterSpacing: -0.1 },
  badgeWrap: { marginLeft: 8 },
});

export default memo(ConversationItemComponent);
