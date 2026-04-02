// src/components/chat/MessageActionMenu.tsx
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import {
    Copy,
    Forward,
    Pencil,
    Reply,
    Star,
    StarOff,
    Trash2,
} from "lucide-react-native";
import React, { memo } from "react";
import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity
} from "react-native";

interface MessageActionMenuProps {
  visible: boolean;
  onClose: () => void;
  isMine: boolean;
  isStarred: boolean;
  content: string;
  onReply: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onDeleteForEveryone?: () => void;
  onForward: () => void;
  onStar: () => void;
}

function MessageActionMenuComponent({
  visible,
  onClose,
  isMine,
  isStarred,
  content,
  onReply,
  onEdit,
  onDelete,
  onDeleteForEveryone,
  onForward,
  onStar,
}: MessageActionMenuProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  const handleCopy = async () => {
    await Clipboard.setStringAsync(content);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

  const actions = [
    {
      icon: Reply,
      label: t.chat.reply,
      onPress: () => {
        onReply();
        onClose();
      },
    },
    { icon: Copy, label: t.chat.copyMessage, onPress: handleCopy },
    {
      icon: Forward,
      label: t.chat.forward,
      onPress: () => {
        onForward();
        onClose();
      },
    },
    {
      icon: isStarred ? StarOff : Star,
      label: isStarred ? "Unstar" : "Star",
      onPress: () => {
        onStar();
        onClose();
      },
    },
    ...(isMine && onEdit
      ? [
          {
            icon: Pencil,
            label: t.chat.editMessage,
            onPress: () => {
              onEdit();
              onClose();
            },
          },
        ]
      : []),
    ...(isMine && onDelete
      ? [
          {
            icon: Trash2,
            label: t.chat.deleteMessage,
            onPress: () => {
              onDelete();
              onClose();
            },
            danger: true,
          },
        ]
      : []),
    ...(isMine && onDeleteForEveryone
      ? [
          {
            icon: Trash2,
            label: t.chat.deleteForEveryone,
            onPress: () => {
              onDeleteForEveryone();
              onClose();
            },
            danger: true,
          },
        ]
      : []),
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.menu, { backgroundColor: colors.surfaceElevated }]}
          onPress={(e) => e.stopPropagation()}
        >
          {actions.map((action, index) => {
            const Icon = action.icon;
            const isDanger =
              (action as Record<string, unknown>).danger === true;
            return (
              <TouchableOpacity
                key={index}
                onPress={action.onPress}
                activeOpacity={0.7}
                style={[
                  styles.menuItem,
                  index < actions.length - 1 && {
                    borderBottomWidth: 0.5,
                    borderBottomColor: colors.separator,
                  },
                ]}
              >
                <Icon
                  size={20}
                  color={isDanger ? colors.danger : colors.textPrimary}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    styles.menuLabel,
                    { color: isDanger ? colors.danger : colors.textPrimary },
                  ]}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "center", alignItems: "center" },
  menu: { width: 260, borderRadius: 16, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  menuLabel: { fontSize: 15, fontWeight: "500" },
});

export default memo(MessageActionMenuComponent);
