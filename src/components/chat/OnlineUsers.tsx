// src/components/chat/OnlineUsers.tsx
import { Avatar } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { db } from "@/lib/db";
import type { ThemeColors, User } from "@/types";
import React, { memo, useEffect, useRef } from "react";
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface OnlineUserItem {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  isOnline: boolean;
}

interface OnlineUsersProps {
  contactUserIds: string[];
  onUserPress: (userId: string) => void;
}

interface CardProps {
  item: OnlineUserItem;
  index: number;
  onPress: (id: string) => void;
  colors: ThemeColors;
}

const OnlineUserCard = memo(function OnlineUserCard({
  item,
  index,
  onPress,
  colors,
}: CardProps) {
  const entryAnim = useRef(new Animated.Value(0)).current;
  const entryScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    const delay = index * ANIMATION.stagger.fast;
    Animated.parallel([
      Animated.timing(entryAnim, {
        toValue: 1,
        duration: ANIMATION.timing.normal,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(entryScale, {
        toValue: 1,
        ...ANIMATION.spring.bouncy,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, entryAnim, entryScale]);

  return (
    <Animated.View
      style={{ opacity: entryAnim, transform: [{ scale: entryScale }] }}
    >
      <TouchableOpacity
        onPress={() => onPress(item.id)}
        activeOpacity={0.7}
        style={styles.userCard}
      >
        <Avatar
          name={item.displayName}
          imageUrl={item.avatarUrl}
          size="lg"
          showRing
          showStatus
          isOnline={item.isOnline}
        />
        <Text
          style={[
            styles.userName,
            {
              color: item.isOnline ? colors.textPrimary : colors.textTertiary,
              fontWeight: item.isOnline ? "600" : "400",
            },
          ]}
          numberOfLines={1}
        >
          {item.displayName.split(" ")[0]}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

function OnlineUsersComponent({
  contactUserIds,
  onUserPress,
}: OnlineUsersProps) {
  const { colors } = useTheme();

  const { data } = db.useQuery(
    contactUserIds.length > 0
      ? { $users: { $: { where: { id: { $in: contactUserIds } } } } }
      : null,
  );

  const users: OnlineUserItem[] = ((data?.$users ?? []) as User[])
    .map((u) => ({
      id: u.id,
      displayName: u.displayName || u.email?.split("@")[0] || "User",
      avatarUrl: u.avatarUrl,
      isOnline: u.isOnline ?? false,
    }))
    .sort((a, b) => {
      if (a.isOnline && !b.isOnline) return -1;
      if (!a.isOnline && b.isOnline) return 1;
      return a.displayName.localeCompare(b.displayName);
    });

  if (users.length === 0) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.separator,
        },
      ]}
    >
      <FlatList
        data={users}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item, index }) => (
          <OnlineUserCard
            item={item}
            index={index}
            onPress={onUserPress}
            colors={colors}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: 0.5, paddingVertical: 12 },
  listContent: { paddingHorizontal: 16, gap: 4 },
  userCard: { alignItems: "center", width: 70 },
  userName: {
    fontSize: 11,
    marginTop: 5,
    textAlign: "center",
    letterSpacing: -0.1,
  },
});

export default memo(OnlineUsersComponent);
