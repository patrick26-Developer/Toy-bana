// src/app/(tabs)/contacts.tsx
import { router } from "expo-router";
import { UserPlus, UserSearch, Users } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  AddContactSheet,
  ContactItem,
  ContactRequestBanner,
} from "@/components/chat";
import { Badge, EmptyState, SearchBar } from "@/components/ui";
import { useTheme } from "@/contexts/ThemeContext";
import { useContacts, useConversations } from "@/hooks";
import type { ContactEntry } from "@/types";

export default function ContactsScreen() {
  const { colors, isDark } = useTheme();
  const {
    contacts,
    allContacts,
    pendingReceived,
    pendingSent,
    isLoading,
    searchQuery,
    setSearchQuery,
    acceptContact,
    rejectContact,
  } = useContacts();
  const { createDM } = useConversations();

  const [showAddSheet, setShowAddSheet] = useState(false);

  const existingContactUserIds: string[] = allContacts
    .map((c) => c.user?.id)
    .filter((id): id is string => Boolean(id));

  const pendingSentUserIds: string[] = pendingSent
    .map((c) => c.user?.id)
    .filter((id): id is string => Boolean(id));

  const handleContactPress = async (userId: string): Promise<void> => {
    try {
      const conversationId = await createDM(userId);
      if (conversationId) {
        router.push({
          pathname: "/chat/[id]" as any,
          params: { id: conversationId },
        });
      }
    } catch (err) {
      console.error("Erreur création DM:", err);
    }
  };

  const handleAccept = async (contactEntryId: string): Promise<void> => {
    await acceptContact(contactEntryId);
  };

  const handleReject = (contactEntryId: string): void => {
    Alert.alert("Refuser", "Refuser cette demande d'ami ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Refuser",
        style: "destructive",
        onPress: () => rejectContact(contactEntryId),
      },
    ]);
  };

  const renderContactItem = ({ item }: { item: ContactEntry }) => {
    const name =
      item.user?.displayName ||
      item.user?.email?.split("@")[0] ||
      "Utilisateur";
    const email = item.user?.email ?? undefined;
    const avatarUrl = item.user?.avatarUrl ?? null;
    const isOnline = item.user?.isOnline ?? false;

    return (
      <ContactItem
        name={name}
        email={email}
        avatarUrl={avatarUrl}
        isOnline={isOnline}
        onPress={() => {
          if (item.user?.id) handleContactPress(item.user.id);
        }}
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* HEADER — Sans shadow */}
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
            paddingBottom: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: "800",
                color: colors.textPrimary,
                letterSpacing: -0.8,
              }}
            >
              Contacts
            </Text>
            {pendingReceived.length > 0 && (
              <Badge
                count={pendingReceived.length}
                variant="danger"
                size="sm"
              />
            )}
          </View>

          <TouchableOpacity
            onPress={() => setShowAddSheet(true)}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: colors.primarySoft,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 20,
            }}
          >
            <UserPlus size={16} color={colors.primary} strokeWidth={2.2} />
            <Text
              style={{ fontSize: 13, fontWeight: "700", color: colors.primary }}
            >
              Ajouter
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Rechercher un contact..."
          />
        </View>
      </View>

      {/* CONTENU */}
      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item.contactEntryId}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={
            <>
              <ContactRequestBanner
                requests={pendingReceived}
                onAccept={handleAccept}
                onReject={handleReject}
              />
              {contacts.length > 0 && (
                <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: colors.textTertiary,
                      textTransform: "uppercase",
                      letterSpacing: 1,
                    }}
                  >
                    {contacts.length} contact{contacts.length > 1 ? "s" : ""}
                  </Text>
                </View>
              )}
            </>
          }
          renderItem={renderContactItem}
          ItemSeparatorComponent={() => (
            <View
              style={{
                height: 0.5,
                backgroundColor: colors.separator,
                marginLeft: 72,
              }}
            />
          )}
          ListEmptyComponent={
            searchQuery.trim() ? (
              <EmptyState
                icon={UserSearch}
                title="Aucun résultat"
                description={`Aucun contact trouvé pour "${searchQuery}"`}
              />
            ) : (
              <EmptyState
                icon={Users}
                title="Aucun contact"
                description='Ajoutez des amis en appuyant sur "Ajouter"'
                actionLabel="Ajouter un ami"
                onAction={() => setShowAddSheet(true)}
              />
            )
          }
          removeClippedSubviews
          contentContainerStyle={
            contacts.length === 0 && pendingReceived.length === 0
              ? { flex: 1 }
              : { paddingBottom: 20 }
          }
          style={{ backgroundColor: colors.background }}
        />
      )}

      {/* FAB — Sans shadow */}
      <TouchableOpacity
        onPress={() => setShowAddSheet(true)}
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
        <UserPlus size={22} color="#FFFFFF" strokeWidth={2.2} />
      </TouchableOpacity>

      <AddContactSheet
        visible={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        existingContactUserIds={existingContactUserIds}
        pendingSentUserIds={pendingSentUserIds}
      />
    </View>
  );
}
