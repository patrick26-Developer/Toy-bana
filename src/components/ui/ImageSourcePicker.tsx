// src/components/ui/ImageSourcePicker.tsx
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { withOpacity } from "@/lib/utils";
import { Camera, ImageIcon, X } from "lucide-react-native";
import React, { memo } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type ImageSource = "gallery" | "camera";

interface ImageSourcePickerProps {
  visible: boolean;
  onSelect: (source: ImageSource) => void;
  onClose: () => void;
  title?: string;
}

function ImageSourcePickerComponent({
  visible,
  onSelect,
  onClose,
  title,
}: ImageSourcePickerProps) {
  const { colors } = useTheme();
  const { t } = useI18n();

  const displayTitle = title || t.chat.choosePhoto;

  const options: Array<{
    id: ImageSource;
    icon: typeof Camera;
    label: string;
    description: string;
  }> = [
    {
      id: "camera",
      icon: Camera,
      label: t.chat.takePhoto,
      description: t.chat.camera,
    },
    {
      id: "gallery",
      icon: ImageIcon,
      label: t.chat.choosePhoto,
      description: t.chat.gallery,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.handle}>
            <View
              style={[styles.handleBar, { backgroundColor: colors.border }]}
            />
          </View>

          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {displayTitle}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              style={styles.closeBtn}
            >
              <X size={22} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <View style={styles.options}>
            {options.map((option) => {
              const Icon = option.icon;
              return (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => {
                    onSelect(option.id);
                    onClose();
                  }}
                  activeOpacity={0.7}
                  style={[
                    styles.optionRow,
                    { backgroundColor: colors.surfaceHover },
                  ]}
                >
                  <View
                    style={[
                      styles.optionIcon,
                      { backgroundColor: withOpacity(colors.primary, 0.08) },
                    ]}
                  >
                    <Icon size={24} color={colors.primary} strokeWidth={2} />
                  </View>
                  <View style={styles.optionText}>
                    <Text
                      style={[
                        styles.optionLabel,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {option.label}
                    </Text>
                    <Text
                      style={[
                        styles.optionDesc,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {option.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    paddingTop: 16,
  },
  handle: { alignItems: "center", marginBottom: 16 },
  handleBar: { width: 40, height: 4, borderRadius: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  closeBtn: { padding: 4, borderRadius: 20 },
  options: { gap: 8, paddingHorizontal: 24 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 16,
    padding: 16,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: { flex: 1 },
  optionLabel: { fontSize: 16, fontWeight: "600" },
  optionDesc: { fontSize: 13, marginTop: 2 },
});

export default memo(ImageSourcePickerComponent);
