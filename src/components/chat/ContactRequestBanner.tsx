// src/components/chat/ContactRequestBanner.tsx
import { Avatar } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { withOpacity } from "@/lib/utils";
import type { ContactEntry, ThemeColors } from "@/types";
import * as Haptics from "expo-haptics";
import { Check, ChevronRight, UserPlus, X } from "lucide-react-native";
import React, { memo, useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface ContactRequestBannerProps {
  requests: ContactEntry[];
  onAccept: (contactEntryId: string) => void;
  onReject: (contactEntryId: string) => void;
  onViewAll?: () => void;
}

interface RequestItemProps {
  name: string;
  avatarUrl?: string | null;
  viaLabel: string;
  colors: ThemeColors;
  index: number;
  onAccept: () => void;
  onReject: () => void;
  acceptLabel: string;
  rejectLabel: string;
}

function RequestItem({
  name,
  avatarUrl,
  viaLabel,
  colors,
  index,
  onAccept,
  onReject,
  acceptLabel,
  rejectLabel,
}: RequestItemProps) {
  const itemAnim = useRef(new Animated.Value(0)).current;
  const itemTranslate = useRef(new Animated.Value(15)).current;

  useEffect(() => {
    const delay = 150 + index * ANIMATION.stagger.normal;
    Animated.parallel([
      Animated.timing(itemAnim, {
        toValue: 1,
        duration: ANIMATION.timing.normal,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(itemTranslate, {
        toValue: 0,
        ...ANIMATION.spring.gentle,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, itemAnim, itemTranslate]);

  return (
    <Animated.View
      style={[
        styles.requestItem,
        { opacity: itemAnim, transform: [{ translateX: itemTranslate }] },
      ]}
    >
      <Avatar name={name} imageUrl={avatarUrl} size="md" />
      <View style={styles.requestInfo}>
        <Text
          style={[styles.requestName, { color: colors.textPrimary }]}
          numberOfLines={1}
        >
          {name}
        </Text>
        <Text style={[styles.requestVia, { color: colors.textTertiary }]}>
          {viaLabel}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onReject}
        activeOpacity={0.7}
        style={[styles.actionBtn, { backgroundColor: colors.surfaceHover }]}
        accessibilityLabel={rejectLabel}
      >
        <X size={16} color={colors.textSecondary} strokeWidth={2.5} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onAccept}
        activeOpacity={0.7}
        style={[styles.actionBtn, { backgroundColor: colors.primary }]}
        accessibilityLabel={acceptLabel}
      >
        <Check size={16} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>
    </Animated.View>
  );
}

function ContactRequestBannerComponent({
  requests,
  onAccept,
  onReject,
  onViewAll,
}: ContactRequestBannerProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const slideAnim = useRef(new Animated.Value(-50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (requests.length > 0) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          ...ANIMATION.spring.gentle,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: ANIMATION.timing.normal,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [requests.length, slideAnim, opacityAnim]);

  if (requests.length === 0) return null;

  const visibleRequests = requests.slice(0, 3);
  const hasMore = requests.length > 3;

  const handleAccept = (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onAccept(id);
  };
  const handleReject = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onReject(id);
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: withOpacity(colors.primary, isDark ? 0.04 : 0.02),
          borderBottomColor: colors.separator,
          opacity: opacityAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[styles.headerIcon, { backgroundColor: colors.primarySoft }]}
          >
            <UserPlus size={14} color={colors.primary} strokeWidth={2.5} />
          </View>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {t.contacts.pendingReceived}
          </Text>
        </View>
        <View
          style={[styles.countBadge, { backgroundColor: colors.primaryMuted }]}
        >
          <Text style={[styles.countText, { color: colors.primary }]}>
            {requests.length}
          </Text>
        </View>
      </View>

      {visibleRequests.map((request, index) => {
        const name =
          request.user?.displayName ||
          request.user?.email?.split("@")[0] ||
          "User";
        const viaLabel =
          request.addedVia === "phone"
            ? `${t.contacts.addedVia} ${t.profile.phone.toLowerCase()}`
            : `${t.contacts.addedVia} ${t.profile.email.toLowerCase()}`;

        return (
          <RequestItem
            key={request.contactEntryId}
            name={name}
            avatarUrl={request.user?.avatarUrl}
            viaLabel={viaLabel}
            colors={colors}
            index={index}
            onAccept={() => handleAccept(request.contactEntryId)}
            onReject={() => handleReject(request.contactEntryId)}
            acceptLabel={t.contacts.accept}
            rejectLabel={t.contacts.reject}
          />
        );
      })}

      {hasMore && onViewAll && (
        <TouchableOpacity
          onPress={onViewAll}
          activeOpacity={0.7}
          style={[styles.viewAllBtn, { backgroundColor: colors.surfaceHover }]}
        >
          <Text style={[styles.viewAllText, { color: colors.primary }]}>
            {t.contacts.pendingReceived} ({requests.length})
          </Text>
          <ChevronRight size={16} color={colors.primary} strokeWidth={2} />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { borderBottomWidth: 0.5, paddingBottom: 8 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 14, fontWeight: "700", letterSpacing: -0.2 },
  countBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  countText: { fontSize: 12, fontWeight: "700" },
  requestItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  requestInfo: { flex: 1 },
  requestName: { fontSize: 14.5, fontWeight: "600", letterSpacing: -0.1 },
  requestVia: { fontSize: 12, marginTop: 1 },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginHorizontal: 16,
    marginTop: 4,
    paddingVertical: 10,
    borderRadius: 12,
  },
  viewAllText: { fontSize: 13, fontWeight: "600" },
});

export default memo(ContactRequestBannerComponent);
