// src/components/ui/Avatar.tsx
import { DIMENSIONS, SEMANTIC_COLORS } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { getColorForName, getInitials } from "@/lib/utils";
import { Image } from "expo-image";
import { Camera, User } from "lucide-react-native";
import React, { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "profile";

interface AvatarProps {
  name: string;
  imageUrl?: string | null;
  size?: AvatarSize;
  showStatus?: boolean;
  isOnline?: boolean;
  showRing?: boolean;
  editable?: boolean;
  onEditPress?: () => void;
}

const SIZE_CONFIG: Record<
  AvatarSize,
  {
    dimension: number;
    textSize: number;
    textWeight: "600" | "700" | "800";
    statusSize: number;
    statusBorder: number;
    ringWidth: number;
    ringGap: number;
    editIconSize: number;
    editButtonSize: number;
  }
> = {
  xs: {
    dimension: DIMENSIONS.avatar.xs,
    textSize: 10,
    textWeight: "600",
    statusSize: 8,
    statusBorder: 1.5,
    ringWidth: 1.5,
    ringGap: 1,
    editIconSize: 8,
    editButtonSize: 16,
  },
  sm: {
    dimension: DIMENSIONS.avatar.sm,
    textSize: 12,
    textWeight: "600",
    statusSize: 10,
    statusBorder: 1.5,
    ringWidth: 2,
    ringGap: 2,
    editIconSize: 10,
    editButtonSize: 20,
  },
  md: {
    dimension: DIMENSIONS.avatar.md,
    textSize: 14,
    textWeight: "700",
    statusSize: 12,
    statusBorder: 2,
    ringWidth: 2,
    ringGap: 2,
    editIconSize: 12,
    editButtonSize: 24,
  },
  lg: {
    dimension: DIMENSIONS.avatar.lg,
    textSize: 16,
    textWeight: "700",
    statusSize: 14,
    statusBorder: 2,
    ringWidth: 2.5,
    ringGap: 2,
    editIconSize: 14,
    editButtonSize: 28,
  },
  xl: {
    dimension: DIMENSIONS.avatar.xl,
    textSize: 20,
    textWeight: "700",
    statusSize: 16,
    statusBorder: 2.5,
    ringWidth: 3,
    ringGap: 3,
    editIconSize: 16,
    editButtonSize: 32,
  },
  xxl: {
    dimension: DIMENSIONS.avatar.xxl,
    textSize: 28,
    textWeight: "800",
    statusSize: 18,
    statusBorder: 3,
    ringWidth: 3,
    ringGap: 3,
    editIconSize: 18,
    editButtonSize: 36,
  },
  profile: {
    dimension: DIMENSIONS.avatar.profile,
    textSize: 36,
    textWeight: "800",
    statusSize: 22,
    statusBorder: 3.5,
    ringWidth: 3.5,
    ringGap: 3,
    editIconSize: 20,
    editButtonSize: 40,
  },
};

function AvatarComponent({
  name,
  imageUrl,
  size = "md",
  showStatus = false,
  isOnline = false,
  showRing = false,
  editable = false,
  onEditPress,
}: AvatarProps) {
  const { colors } = useTheme();
  const config = SIZE_CONFIG[size];
  const initials = getInitials(name);
  const bgColor = getColorForName(name);

  const totalDimension = showRing
    ? config.dimension + (config.ringWidth + config.ringGap) * 2
    : config.dimension;

  const avatarContent = (
    <View style={{ width: totalDimension, height: totalDimension }}>
      {showRing && (
        <View
          style={[
            styles.ring,
            {
              width: totalDimension,
              height: totalDimension,
              borderRadius: totalDimension / 2,
              borderWidth: config.ringWidth,
              borderColor: isOnline ? colors.primary : colors.border,
            },
          ]}
        />
      )}

      <View
        style={[
          styles.avatarCenter,
          { width: totalDimension, height: totalDimension },
        ]}
      >
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{
              width: config.dimension,
              height: config.dimension,
              borderRadius: config.dimension / 2,
            }}
            contentFit="cover"
            transition={250}
            cachePolicy="memory-disk"
            recyclingKey={imageUrl}
            placeholder={{ thumbhash: undefined }}
          />
        ) : (
          <View
            style={[
              styles.placeholder,
              {
                width: config.dimension,
                height: config.dimension,
                borderRadius: config.dimension / 2,
                backgroundColor: bgColor,
              },
            ]}
          >
            {initials ? (
              <Text
                style={{
                  fontSize: config.textSize,
                  fontWeight: config.textWeight,
                  color: "#FFFFFF",
                }}
              >
                {initials}
              </Text>
            ) : (
              <User size={config.dimension * 0.45} color="#FFFFFF" />
            )}
          </View>
        )}
      </View>

      {showStatus && (
        <View
          style={[
            styles.statusDot,
            {
              width: config.statusSize,
              height: config.statusSize,
              borderRadius: config.statusSize / 2,
              backgroundColor: isOnline
                ? SEMANTIC_COLORS.online
                : SEMANTIC_COLORS.offline,
              borderWidth: config.statusBorder,
              borderColor: colors.surface,
              bottom: showRing ? config.ringGap : 0,
              right: showRing ? config.ringGap : 0,
            },
          ]}
        />
      )}

      {editable && (
        <View
          style={[
            styles.editButton,
            {
              width: config.editButtonSize,
              height: config.editButtonSize,
              borderRadius: config.editButtonSize / 2,
              backgroundColor: colors.primary,
              borderWidth: 2.5,
              borderColor: colors.surface,
              bottom: showRing ? config.ringGap - 2 : -2,
              right: showRing ? config.ringGap - 2 : -2,
            },
          ]}
        >
          <Camera
            size={config.editIconSize}
            color="#FFFFFF"
            strokeWidth={2.5}
          />
        </View>
      )}
    </View>
  );

  if (editable && onEditPress) {
    return (
      <Pressable
        onPress={onEditPress}
        style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
      >
        {avatarContent}
      </Pressable>
    );
  }

  return avatarContent;
}

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCenter: { alignItems: "center", justifyContent: "center" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  statusDot: { position: "absolute" },
  editButton: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(AvatarComponent);
