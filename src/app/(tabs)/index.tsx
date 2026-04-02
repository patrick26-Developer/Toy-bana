// src/app/(tabs)/index.tsx
import { router } from "expo-router";
import { MessageSquare, Pencil, Search, X } from "lucide-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ConversationItem, OnlineUsers } from "@/components/chat";
import { EmptyState } from "@/components/ui";
import { useTheme } from "@/contexts/ThemeContext";
import { useContacts, useConversations, useLastSeen } from "@/hooks";
import { db } from "@/lib/db";

export default function ConversationsScreen() {
  const { colors, isDark } = useTheme();
  const { conversations, isLoading } = useConversations();
  const { allContacts } = useContacts();
  const { user } = db.useAuth();

  useLastSeen(user?.id);

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const searchInputRef = useRef<TextInput>(null);

  const contactUserIds = allContacts
    .map((c) => c.user?.id)
    .filter((id): id is string => Boolean(id));

  const filteredConversations = searchQuery.trim()
    ? conversations.filter((c) =>
        c.displayName.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : conversations;

  const handleOpenConversation = (conversationId: string): void => {
    router.push({
      pathname: "/chat/[id]" as any,
      params: { id: conversationId },
    });
  };

  const toggleSearch = (): void => {
    if (isSearchVisible) {
      setSearchQuery("");
      setIsSearchVisible(false);
    } else {
      setIsSearchVisible(true);
      setTimeout(() => searchInputRef.current?.focus(), 200);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* HEADER */}
      <View
        style={{
          backgroundColor: isDark
            ? "rgba(10,10,10,0.95)"
            : "rgba(255,255,255,0.95)",
          borderBottomWidth: 0.5,
          borderBottomColor: colors.separator,
          paddingTop: 56,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingBottom: isSearchVisible ? 8 : 14,
          }}
        >
          <Text
            style={{
              fontSize: 28,
              fontWeight: "800",
              color: colors.textPrimary,
              letterSpacing: -0.8,
            }}
          >
            Toyébana
          </Text>
          <TouchableOpacity
            onPress={toggleSearch}
            activeOpacity={0.7}
            style={{
              padding: 10,
              borderRadius: 22,
              backgroundColor: isSearchVisible
                ? colors.primarySoft
                : "transparent",
            }}
          >
            {isSearchVisible ? (
              <X size={22} color={colors.primary} strokeWidth={2} />
            ) : (
              <Search size={22} color={colors.textPrimary} strokeWidth={2} />
            )}
          </TouchableOpacity>
        </View>

        {isSearchVisible && (
          <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.06)"
                  : "rgba(0,0,0,0.04)",
                borderRadius: 14,
                paddingHorizontal: 14,
                height: 42,
              }}
            >
              <Search size={16} color={colors.textTertiary} strokeWidth={2} />
              <TextInput
                ref={searchInputRef}
                style={{
                  flex: 1,
                  marginLeft: 10,
                  fontSize: 15,
                  color: colors.textPrimary,
                  padding: 0,
                }}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Rechercher..."
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="none"
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  activeOpacity={0.7}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: colors.textTertiary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X
                    size={12}
                    color={isDark ? "#000" : "#FFF"}
                    strokeWidth={3}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <OnlineUsers
              contactUserIds={contactUserIds}
              onUserPress={(userId: string) => {
                const dm = conversations.find(
                  (c) =>
                    !c.isGroup &&
                    c.otherMembers.some((m) => m.user?.id === userId),
                );
                if (dm) handleOpenConversation(dm.id);
                else router.push("/(tabs)/contacts" as any);
              }}
            />
          }
          renderItem={({ item, index }) => (
            <ConversationItem
              conversation={item}
              onPress={() => handleOpenConversation(item.id)}
              animationIndex={index}
            />
          )}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: 0.5,
                backgroundColor: colors.separator,
                marginLeft: 80,
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={MessageSquare}
              title="Aucune conversation"
              description="Ajoutez des amis pour commencer à discuter"
              actionLabel="Voir les contacts"
              onAction={() => router.push("/(tabs)/contacts" as any)}
            />
          }
          removeClippedSubviews
          contentContainerStyle={
            filteredConversations.length === 0
              ? { flex: 1 }
              : { paddingBottom: 20 }
          }
          style={{ backgroundColor: colors.background }}
        />
      )}

      <TouchableOpacity
        onPress={() => router.push("/(tabs)/contacts" as any)}
        activeOpacity={0.85}
        style={{
          position: "absolute",
          bottom: 100,
          right: 20,
          width: 56,
          height: 56,
          borderRadius: 16,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Pencil size={22} color="#FFFFFF" strokeWidth={2.2} />
      </TouchableOpacity>
    </View>
  );
}
