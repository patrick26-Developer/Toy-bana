// src/components/chat/AddContactSheet.tsx
import { Avatar } from "@/components/ui";
import { ANIMATION } from "@/constants/theme";
import { useTheme } from "@/contexts/ThemeContext";
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import { isValidEmail, isValidPhone, withOpacity } from "@/lib/utils";
import type { ContactAddedVia, User } from "@/types";
import { id } from "@instantdb/react-native";
import * as Haptics from "expo-haptics";
import {
  AtSign,
  Check,
  Clock,
  Phone,
  Search,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react-native";
import React, { memo, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type SearchMode = "email" | "phone";
type SearchState =
  | "idle"
  | "searching"
  | "found"
  | "not_found"
  | "already_contact"
  | "already_pending"
  | "is_self"
  | "sent";

interface AddContactSheetProps {
  visible: boolean;
  onClose: () => void;
  existingContactUserIds: string[];
  pendingSentUserIds: string[];
}

function AddContactSheetComponent({
  visible,
  onClose,
  existingContactUserIds,
  pendingSentUserIds,
}: AddContactSheetProps) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const { user } = db.useAuth();

  const [mode, setMode] = useState<SearchMode>("email");
  const [query, setQuery] = useState("");
  const [searchState, setSearchState] = useState<SearchState>("idle");
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const [isSending, setIsSending] = useState(false);

  const resultOpacity = useRef(new Animated.Value(0)).current;
  const resultTranslateY = useRef(new Animated.Value(15)).current;
  const inputRef = useRef<TextInput>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const animateResult = useCallback((): void => {
    resultOpacity.setValue(0);
    resultTranslateY.setValue(15);
    Animated.parallel([
      Animated.spring(resultOpacity, {
        toValue: 1,
        ...ANIMATION.spring.gentle,
        useNativeDriver: true,
      }),
      Animated.spring(resultTranslateY, {
        toValue: 0,
        ...ANIMATION.spring.gentle,
        useNativeDriver: true,
      }),
    ]).start();
  }, [resultOpacity, resultTranslateY]);

  const switchMode = useCallback((newMode: SearchMode): void => {
    setMode(newMode);
    setQuery("");
    setSearchState("idle");
    setFoundUser(null);
    setTimeout(() => inputRef.current?.focus(), 150);
  }, []);

  const handleSearch = useCallback(async (): Promise<void> => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed || !user) return;
    if (mode === "email" && !isValidEmail(trimmed)) return;
    if (mode === "phone" && !isValidPhone(trimmed)) return;
    if (mode === "email" && trimmed === user.email?.toLowerCase()) {
      setSearchState("is_self");
      animateResult();
      return;
    }

    setSearchState("searching");
    setFoundUser(null);

    try {
      let found: User | null = null;
      if (mode === "email") {
        const { data } = await db.queryOnce({
          $users: { $: { where: { email: trimmed } } },
        });
        found = (data?.$users?.[0] as User | undefined) ?? null;
      } else {
        const normalized = trimmed.replace(/[\s\-()]/g, "");
        const [r1, r2] = await Promise.all([
          db.queryOnce({
            $users: { $: { where: { phoneNumber: normalized } } },
          }),
          db.queryOnce({ $users: { $: { where: { phoneNumber: trimmed } } } }),
        ]);
        found =
          (r1.data?.$users?.[0] as User | undefined) ??
          (r2.data?.$users?.[0] as User | undefined) ??
          null;
      }

      if (!found) {
        setSearchState("not_found");
        animateResult();
        return;
      }
      if (found.id === user.id) {
        setSearchState("is_self");
        animateResult();
        return;
      }
      if (existingContactUserIds.includes(found.id)) {
        setFoundUser(found);
        setSearchState("already_contact");
        animateResult();
        return;
      }
      if (pendingSentUserIds.includes(found.id)) {
        setFoundUser(found);
        setSearchState("already_pending");
        animateResult();
        return;
      }

      setFoundUser(found);
      setSearchState("found");
      animateResult();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setSearchState("not_found");
      animateResult();
    }
  }, [
    query,
    user,
    mode,
    existingContactUserIds,
    pendingSentUserIds,
    animateResult,
  ]);

  const handleSendRequest = useCallback(async (): Promise<void> => {
    if (!user || !foundUser) return;
    setIsSending(true);
    try {
      const contactId = id();
      const addedVia: ContactAddedVia = mode;
      await db.transact(
        db.tx.contacts[contactId]
          .update({
            status: "pending",
            createdAt: Date.now(),
            initiatedBy: user.id,
            addedVia,
          })
          .link({ owner: user.id, contact: foundUser.id }),
      );
      setSearchState("sent");
      animateResult();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      closeTimeoutRef.current = setTimeout(handleClose, 2000);
    } catch (err) {
      console.error("Send request error:", err);
    } finally {
      setIsSending(false);
    }
  }, [user, foundUser, mode, animateResult]);

  const handleClose = useCallback((): void => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setQuery("");
    setSearchState("idle");
    setFoundUser(null);
    setMode("email");
    onClose();
  }, [onClose]);

  const getDisplayName = (): string =>
    foundUser?.displayName || foundUser?.email?.split("@")[0] || "User";

  const statusConfigs: Record<
    string,
    { bg: string; color: string; icon: typeof Check; text: string } | undefined
  > = {
    already_contact: {
      bg: colors.primarySoft,
      color: colors.primary,
      icon: UserCheck,
      text: t.contacts.alreadyContact,
    },
    already_pending: {
      bg: colors.warningLight,
      color: colors.warning,
      icon: Clock,
      text: t.contacts.pendingRequest,
    },
    sent: {
      bg: colors.successLight,
      color: colors.success,
      icon: Check,
      text: t.contacts.requestSent,
    },
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.header,
            {
              backgroundColor: isDark
                ? "rgba(10,10,10,0.97)"
                : "rgba(255,255,255,0.97)",
              borderBottomColor: colors.separator,
            },
          ]}
        >
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            {t.contacts.addContact}
          </Text>
          <TouchableOpacity
            onPress={handleClose}
            activeOpacity={0.7}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceHover }]}
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {t.contacts.searchUser}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t.contacts.searchPlaceholder}
          </Text>

          <View
            style={[styles.modeTabs, { backgroundColor: colors.surfaceHover }]}
          >
            {(["email", "phone"] as SearchMode[]).map((m) => {
              const isActive = mode === m;
              const Icon = m === "email" ? AtSign : Phone;
              const label = m === "email" ? t.profile.email : t.profile.phone;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => switchMode(m)}
                  activeOpacity={0.8}
                  style={[
                    styles.modeTab,
                    {
                      backgroundColor: isActive
                        ? colors.surface
                        : "transparent",
                    },
                  ]}
                >
                  <Icon
                    size={14}
                    color={isActive ? colors.primary : colors.textTertiary}
                    strokeWidth={2.5}
                  />
                  <Text
                    style={[
                      styles.modeTabText,
                      {
                        color: isActive ? colors.primary : colors.textTertiary,
                        fontWeight: isActive ? "700" : "500",
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              styles.inputRow,
              {
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.04)"
                  : colors.surface,
                borderColor:
                  searchState === "found" || searchState === "sent"
                    ? colors.primary
                    : searchState === "not_found" || searchState === "is_self"
                      ? colors.danger
                      : query.length > 0
                        ? withOpacity(colors.primary, 0.3)
                        : colors.border,
              },
            ]}
          >
            <View style={styles.inputIcon}>
              {mode === "email" ? (
                <AtSign size={18} color={colors.textTertiary} strokeWidth={2} />
              ) : (
                <Phone size={18} color={colors.textTertiary} strokeWidth={2} />
              )}
            </View>
            <TextInput
              ref={inputRef}
              style={[styles.input, { color: colors.textPrimary }]}
              value={query}
              onChangeText={(text) => {
                setQuery(text);
                if (searchState !== "idle" && searchState !== "searching") {
                  setSearchState("idle");
                  setFoundUser(null);
                }
              }}
              placeholder={
                mode === "email"
                  ? t.auth.emailPlaceholder
                  : t.profile.phonePlaceholder
              }
              placeholderTextColor={colors.textTertiary}
              keyboardType={mode === "phone" ? "phone-pad" : "email-address"}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />
            {query.trim().length > 0 && (
              <TouchableOpacity
                onPress={handleSearch}
                activeOpacity={0.7}
                style={[styles.searchBtn, { backgroundColor: colors.primary }]}
              >
                <Search size={18} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            )}
          </View>

          {/* Results */}
          {searchState !== "idle" && (
            <Animated.View
              style={[
                styles.resultContainer,
                {
                  opacity: resultOpacity,
                  transform: [{ translateY: resultTranslateY }],
                },
              ]}
            >
              {searchState === "searching" && (
                <View
                  style={[
                    styles.resultCard,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text
                    style={[
                      styles.resultLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t.loading}
                  </Text>
                </View>
              )}
              {searchState === "not_found" && (
                <View
                  style={[
                    styles.resultCard,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <View
                    style={[
                      styles.resultIcon,
                      { backgroundColor: colors.dangerLight },
                    ]}
                  >
                    <Search size={28} color={colors.danger} />
                  </View>
                  <Text
                    style={[styles.resultTitle, { color: colors.textPrimary }]}
                  >
                    {t.contacts.noResults}
                  </Text>
                </View>
              )}
              {searchState === "is_self" && (
                <View
                  style={[
                    styles.resultCard,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <View
                    style={[
                      styles.resultIcon,
                      { backgroundColor: colors.warningLight },
                    ]}
                  >
                    <UserCheck size={28} color={colors.warning} />
                  </View>
                  <Text
                    style={[styles.resultTitle, { color: colors.textPrimary }]}
                  >
                    {t.errors.alreadyExists}
                  </Text>
                </View>
              )}
              {(searchState === "found" ||
                searchState === "already_contact" ||
                searchState === "already_pending" ||
                searchState === "sent") &&
                foundUser && (
                  <View
                    style={[
                      styles.foundCard,
                      { backgroundColor: colors.surface },
                    ]}
                  >
                    <View style={styles.foundProfile}>
                      <Avatar
                        name={getDisplayName()}
                        imageUrl={foundUser.avatarUrl}
                        size="xl"
                      />
                      <Text
                        style={[
                          styles.foundName,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {getDisplayName()}
                      </Text>
                      {foundUser.email && (
                        <Text
                          style={[
                            styles.foundEmail,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {foundUser.email}
                        </Text>
                      )}
                    </View>
                    <View style={styles.foundActions}>
                      {searchState === "found" && (
                        <TouchableOpacity
                          onPress={handleSendRequest}
                          activeOpacity={0.8}
                          disabled={isSending}
                          style={[
                            styles.sendButton,
                            {
                              backgroundColor: colors.primary,
                              opacity: isSending ? 0.6 : 1,
                            },
                          ]}
                        >
                          {isSending ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <UserPlus size={18} color="#FFFFFF" />
                          )}
                          <Text style={styles.sendButtonText}>
                            {isSending ? t.loading : t.contacts.addContact}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {(() => {
                        const cfg = statusConfigs[searchState];
                        if (!cfg) return null;
                        const Icon = cfg.icon;
                        return (
                          <View
                            style={[
                              styles.statusBadge,
                              { backgroundColor: cfg.bg },
                            ]}
                          >
                            <Icon
                              size={18}
                              color={cfg.color}
                              strokeWidth={2.5}
                            />
                            <Text
                              style={[styles.statusText, { color: cfg.color }]}
                            >
                              {cfg.text}
                            </Text>
                          </View>
                        );
                      })()}
                    </View>
                  </View>
                )}
            </Animated.View>
          )}
        </View>

        {pendingSentUserIds.length > 0 && (
          <View style={[styles.footer, { borderTopColor: colors.separator }]}>
            <Clock size={14} color={colors.textTertiary} strokeWidth={2} />
            <Text style={[styles.footerText, { color: colors.textTertiary }]}>
              {pendingSentUserIds.length} {t.contacts.pendingSent.toLowerCase()}
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 56,
    borderBottomWidth: 0.5,
  },
  headerTitle: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 24 },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  subtitle: { fontSize: 14, textAlign: "center", marginBottom: 24 },
  modeTabs: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  modeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    paddingVertical: 10,
  },
  modeTabText: { fontSize: 13 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  inputIcon: { paddingLeft: 16 },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 14,
    paddingLeft: 10,
    paddingRight: 8,
  },
  searchBtn: {
    marginRight: 6,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  resultContainer: { marginTop: 24 },
  resultCard: {
    alignItems: "center",
    gap: 12,
    borderRadius: 20,
    paddingVertical: 40,
  },
  resultIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  resultTitle: { fontSize: 16, fontWeight: "700" },
  resultLabel: { fontSize: 14, fontWeight: "500", marginTop: 8 },
  foundCard: { borderRadius: 20, padding: 20 },
  foundProfile: { alignItems: "center", gap: 8 },
  foundName: { fontSize: 18, fontWeight: "700", marginTop: 4 },
  foundEmail: { fontSize: 13 },
  foundActions: { marginTop: 20 },
  sendButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  sendButtonText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  statusText: { fontSize: 15, fontWeight: "700" },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 0.5,
  },
  footerText: { fontSize: 12, fontWeight: "500" },
});

export default memo(AddContactSheetComponent);
