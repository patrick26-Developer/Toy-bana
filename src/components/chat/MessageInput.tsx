// src/components/chat/MessageInput.tsx
import { ProgressBar } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { withOpacity } from "@/lib/utils";
import type { ReplyToData } from "@/types";
import {
  Camera,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  SendHorizonal,
  X,
} from "lucide-react-native";
import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface MessageInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onKeyPress?: () => void;
  onAttachImage?: (source: "gallery" | "camera") => void;
  onAttachDocument?: () => void;
  onRecordVoice?: () => void;
  isUploading?: boolean;
  uploadProgress?: number;
  disabled?: boolean;
  replyTo?: ReplyToData | null;
  onCancelReply?: () => void;
}

function MessageInputComponent({
  value,
  onChangeText,
  onSend,
  onKeyPress,
  onAttachImage,
  onAttachDocument,
  onRecordVoice,
  isUploading = false,
  uploadProgress = 0,
  disabled = false,
  replyTo,
  onCancelReply,
}: MessageInputProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const inputRef = useRef<TextInput>(null);
  const [inputHeight, setInputHeight] = useState(24);
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const attachMenuAnim = useRef(new Animated.Value(0)).current;
  const sendButtonScale = useRef(new Animated.Value(0.5)).current;
  const sendButtonOpacity = useRef(new Animated.Value(0.3)).current;
  const replyAnim = useRef(new Animated.Value(0)).current;

  const hasText = value.trim().length > 0;
  const isDisabled = disabled || isUploading;

  // Animate send button based on hasText
  useEffect(() => {
    Animated.parallel([
      Animated.spring(sendButtonScale, {
        toValue: hasText ? 1 : 0.5,
        ...ANIMATION.spring.bouncy,
        useNativeDriver: true,
      }),
      Animated.timing(sendButtonOpacity, {
        toValue: hasText ? 1 : 0.3,
        duration: ANIMATION.timing.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hasText, sendButtonScale, sendButtonOpacity]);

  // Animate reply preview
  useEffect(() => {
    Animated.spring(replyAnim, {
      toValue: replyTo ? 1 : 0,
      ...ANIMATION.spring.stiff,
      useNativeDriver: true,
    }).start();
  }, [replyTo, replyAnim]);

  const handleChangeText = useCallback(
    (text: string) => {
      onChangeText(text);
      onKeyPress?.();
    },
    [onChangeText, onKeyPress],
  );

  const handleSend = useCallback(() => {
    if (!hasText || isDisabled) return;
    onSend();
    setInputHeight(24);
  }, [hasText, isDisabled, onSend]);

  const toggleAttachMenu = useCallback(() => {
    const opening = !showAttachMenu;
    setShowAttachMenu(opening);
    Animated.spring(attachMenuAnim, {
      toValue: opening ? 1 : 0,
      ...ANIMATION.spring.stiff,
      useNativeDriver: true,
    }).start();
  }, [showAttachMenu, attachMenuAnim]);

  const attachOptions = [
    {
      id: "gallery" as const,
      icon: ImageIcon,
      label: t.chat.gallery,
      color: "#10B981",
      onPress: () => {
        onAttachImage?.("gallery");
        toggleAttachMenu();
      },
    },
    {
      id: "camera" as const,
      icon: Camera,
      label: t.chat.camera,
      color: "#3B82F6",
      onPress: () => {
        onAttachImage?.("camera");
        toggleAttachMenu();
      },
    },
    {
      id: "document" as const,
      icon: FileText,
      label: t.chat.documentPicker,
      color: "#8B5CF6",
      onPress: () => {
        onAttachDocument?.();
        toggleAttachMenu();
      },
    },
  ];

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: isDark
            ? "rgba(10,10,10,0.97)"
            : "rgba(255,255,255,0.97)",
        },
      ]}
    >
      {isUploading && (
        <View style={styles.progressWrap}>
          <ProgressBar progress={uploadProgress} height={3} />
        </View>
      )}

      {/* Reply preview */}
      {replyTo && (
        <Animated.View
          style={[
            styles.replyPreview,
            {
              backgroundColor: colors.surfaceHover,
              borderLeftColor: colors.primary,
              opacity: replyAnim,
              transform: [
                {
                  translateY: replyAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.replyPreviewContent}>
            <Text
              style={[styles.replyPreviewAuthor, { color: colors.primary }]}
              numberOfLines={1}
            >
              {replyTo.authorName}
            </Text>
            <Text
              style={[styles.replyPreviewText, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {replyTo.content}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onCancelReply}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <X size={18} color={colors.textTertiary} strokeWidth={2} />
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Attach menu */}
      {showAttachMenu && (
        <Animated.View
          style={[
            styles.attachMenu,
            {
              backgroundColor: colors.surfaceElevated,
              borderTopColor: colors.separator,
              opacity: attachMenuAnim,
              transform: [
                {
                  translateY: attachMenuAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {attachOptions.map((option, index) => {
            const Icon = option.icon;
            return (
              <Animated.View
                key={option.id}
                style={{
                  opacity: attachMenuAnim,
                  transform: [
                    {
                      translateY: attachMenuAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [15 + index * 5, 0],
                      }),
                    },
                    {
                      scale: attachMenuAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1],
                      }),
                    },
                  ],
                }}
              >
                <TouchableOpacity
                  onPress={option.onPress}
                  activeOpacity={0.7}
                  style={styles.attachOption}
                >
                  <View
                    style={[
                      styles.attachIconBox,
                      { backgroundColor: withOpacity(option.color, 0.08) },
                    ]}
                  >
                    <Icon size={24} color={option.color} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={[
                      styles.attachLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}

      {/* Input row */}
      <View style={[styles.inputRow, { borderTopColor: colors.separator }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.attachBtn}
          onPress={toggleAttachMenu}
          disabled={isDisabled}
        >
          {showAttachMenu ? (
            <X size={22} color={colors.primary} strokeWidth={2} />
          ) : (
            <Paperclip
              size={22}
              color={colors.textTertiary}
              strokeWidth={1.8}
            />
          )}
        </TouchableOpacity>

        <View
          style={[
            styles.inputBox,
            {
              backgroundColor: isDark
                ? "rgba(255,255,255,0.06)"
                : "rgba(0,0,0,0.035)",
            },
          ]}
        >
          <TextInput
            ref={inputRef}
            style={[
              styles.textInput,
              { color: colors.textPrimary, height: Math.max(22, inputHeight) },
            ]}
            value={value}
            onChangeText={handleChangeText}
            placeholder={t.chat.messagePlaceholder}
            placeholderTextColor={colors.textTertiary}
            multiline
            onContentSizeChange={(e) =>
              setInputHeight(Math.min(e.nativeEvent.contentSize.height, 100))
            }
            editable={!isDisabled}
            returnKeyType={Platform.OS === "ios" ? "default" : "send"}
            blurOnSubmit={false}
          />
        </View>

        {hasText ? (
          <Animated.View
            style={{
              transform: [{ scale: sendButtonScale }],
              opacity: sendButtonOpacity,
            }}
          >
            <Pressable
              onPress={handleSend}
              disabled={!hasText || isDisabled}
              style={[styles.sendBtn, { backgroundColor: colors.primary }]}
            >
              <SendHorizonal size={20} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onRecordVoice}
            disabled={isDisabled}
            style={[styles.sendBtn, { backgroundColor: colors.surfaceHover }]}
          >
            <Mic size={20} color={colors.textTertiary} strokeWidth={2} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {},
  progressWrap: { paddingHorizontal: 16, paddingTop: 8 },
  replyPreview: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderLeftWidth: 3,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 8,
  },
  replyPreviewContent: { flex: 1 },
  replyPreviewAuthor: { fontSize: 13, fontWeight: "700" },
  replyPreviewText: { fontSize: 13, marginTop: 1 },
  attachMenu: {
    flexDirection: "row",
    gap: 28,
    paddingHorizontal: 28,
    paddingVertical: 18,
    borderTopWidth: 0.5,
  },
  attachOption: { alignItems: "center", gap: 8 },
  attachIconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  attachLabel: { fontSize: 11, fontWeight: "600", letterSpacing: -0.1 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 30 : 12,
    borderTopWidth: 0.5,
  },
  attachBtn: { padding: 8, borderRadius: 20, marginBottom: 2 },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 10,
    minHeight: 44,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    minHeight: 22,
    padding: 0,
    textAlignVertical: "center",
    letterSpacing: -0.2,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(MessageInputComponent);
