// src/app/(tabs)/profile.tsx
import { router } from "expo-router";
import {
  Bell,
  Check,
  ChevronRight,
  Edit3,
  Globe,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  Moon,
  Palette,
  Phone,
  Shield,
  Sun,
  User,
  UserPlus,
  X,
} from "lucide-react-native";
import React, { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  Avatar,
  Divider,
  ImageSourcePicker,
  ProgressBar,
} from "@/components/ui";
import {
  PaletteSelector,
  ThemeSegmentedControl,
} from "@/components/ui/ThemeToggle";
import { useTheme } from "@/contexts/ThemeContext";
import { useCurrentUser, useGlobalPresence } from "@/hooks";
import { useProfilePhoto } from "@/hooks/useProfilePhoto";
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import type { LucideIcon } from "lucide-react-native";

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const { t, language, toggleLanguage } = useI18n();
  const { user, profile, isLoading, isGuest } = useCurrentUser();
  const { onlineCount } = useGlobalPresence();

  const {
    updateProfilePhoto,
    removeProfilePhoto,
    isUploading,
    uploadProgress,
    error: uploadError,
    clearError,
  } = useProfilePhoto();

  const [isEditing, setIsEditing] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);

  if (isLoading || !user) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]} />
    );
  }

  const displayName =
    profile?.displayName || user.email?.split("@")[0] || "User";

  const startEditing = () => {
    setEditFullName(profile?.displayName || "");
    setEditUsername(profile?.username || "");
    setEditBio(profile?.bio || "");
    setEditPhone(profile?.phoneNumber || "");
    setIsEditing(true);
  };

  const saveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await db.transact(
        db.tx.$users[user.id].update({
          displayName: editFullName.trim() || null,
          username: editUsername.trim().toLowerCase() || null,
          bio: editBio.trim() || null,
          phoneNumber: editPhone.trim() || null,
        }),
      );
      setIsEditing(false);
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageSourceSelect = async (source: "gallery" | "camera") => {
    clearError();
    const url = await updateProfilePhoto(source);
    if (url) {
      setShowImagePicker(false);
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert(
      t.profile.removePhoto,
      t.auth.logoutConfirm.replace(
        t.auth.logout.toLowerCase(),
        t.profile.removePhoto.toLowerCase(),
      ),
      [
        { text: t.cancel, style: "cancel" },
        {
          text: t.delete,
          style: "destructive",
          onPress: () => removeProfilePhoto(),
        },
      ],
    );
  };

  const handleSignOut = () => {
    Alert.alert(t.auth.logout, t.auth.logoutConfirm, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.auth.logout,
        style: "destructive",
        onPress: () => db.auth.signOut(),
      },
    ]);
  };

  const handleLanguageChange = () => {
    toggleLanguage();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* HEADER */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark
              ? "rgba(17,17,17,0.97)"
              : "rgba(255,255,255,0.97)",
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          {t.settings.title}
        </Text>
        <View
          style={[
            styles.onlineBadge,
            { backgroundColor: `${colors.online}15` },
          ]}
        >
          <View
            style={[styles.onlineDot, { backgroundColor: colors.online }]}
          />
          <Text style={[styles.onlineText, { color: colors.online }]}>
            {onlineCount} {t.conversations.online.toLowerCase()}
          </Text>
        </View>
      </View>

      {isUploading && (
        <View style={styles.progressWrap}>
          <ProgressBar progress={uploadProgress} />
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* PROFILE CARD */}
        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: colors.surface,
            },
          ]}
        >
          <Avatar
            name={displayName}
            imageUrl={profile?.avatarUrl}
            size="xxl"
            editable={!isGuest}
            onEditPress={() => {
              if (profile?.avatarUrl) {
                Alert.alert(t.profile.changePhoto, undefined, [
                  {
                    text: t.profile.changePhoto,
                    onPress: () => setShowImagePicker(true),
                  },
                  {
                    text: t.profile.removePhoto,
                    style: "destructive",
                    onPress: handleRemovePhoto,
                  },
                  { text: t.cancel, style: "cancel" },
                ]);
              } else {
                setShowImagePicker(true);
              }
            }}
          />

          {uploadError && (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {uploadError}
            </Text>
          )}

          {!isEditing ? (
            <>
              <Text style={[styles.displayName, { color: colors.textPrimary }]}>
                {displayName}
              </Text>
              {profile?.username && (
                <Text style={[styles.username, { color: colors.primary }]}>
                  @{profile.username}
                </Text>
              )}
              {profile?.bio && (
                <Text style={[styles.bio, { color: colors.textSecondary }]}>
                  {profile.bio}
                </Text>
              )}

              <View style={styles.infoRows}>
                {user.email && (
                  <InfoRow
                    icon={User}
                    label={t.profile.email}
                    value={user.email}
                    colors={colors}
                  />
                )}
                {profile?.phoneNumber && (
                  <InfoRow
                    icon={Phone}
                    label={t.profile.phone}
                    value={profile.phoneNumber}
                    colors={colors}
                  />
                )}
              </View>

              {isGuest && (
                <View
                  style={[
                    styles.guestBadge,
                    { backgroundColor: `${colors.warning}15` },
                  ]}
                >
                  <Text style={[styles.guestText, { color: colors.warning }]}>
                    Mode invité
                  </Text>
                </View>
              )}

              {!isGuest ? (
                <TouchableOpacity
                  onPress={startEditing}
                  activeOpacity={0.7}
                  style={[
                    styles.editBtn,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Edit3 size={16} color={colors.primary} strokeWidth={2} />
                  <Text style={[styles.editBtnText, { color: colors.primary }]}>
                    {t.profile.editProfile}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => router.push("/(auth)/login" as any)}
                  activeOpacity={0.7}
                  style={[
                    styles.createAccountBtn,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <UserPlus size={16} color="#FFFFFF" strokeWidth={2} />
                  <Text style={styles.createAccountText}>
                    {t.auth.welcome.includes("Bienvenue")
                      ? "Créer un compte"
                      : "Create account"}
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View style={styles.editForm}>
              <EditField
                label={t.profile.displayName}
                value={editFullName}
                onChangeText={setEditFullName}
                placeholder={t.profile.displayNamePlaceholder}
                maxLength={50}
                colors={colors}
                autoFocus
              />
              <EditField
                label={t.profile.username}
                value={editUsername}
                onChangeText={setEditUsername}
                placeholder={t.profile.usernamePlaceholder}
                maxLength={30}
                colors={colors}
                autoCapitalize="none"
              />
              <EditField
                label={t.profile.bio}
                value={editBio}
                onChangeText={setEditBio}
                placeholder={t.profile.bioPlaceholder}
                maxLength={150}
                colors={colors}
                multiline
                counter
              />
              <EditField
                label={t.profile.phone}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder={t.profile.phonePlaceholder}
                colors={colors}
                keyboardType="phone-pad"
              />

              <View style={styles.editActions}>
                <TouchableOpacity
                  onPress={() => setIsEditing(false)}
                  activeOpacity={0.7}
                  style={[
                    styles.cancelBtn,
                    { backgroundColor: colors.surfaceHover },
                  ]}
                >
                  <X size={18} color={colors.textSecondary} strokeWidth={2} />
                  <Text
                    style={{ fontWeight: "600", color: colors.textSecondary }}
                  >
                    {t.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={saveProfile}
                  activeOpacity={0.7}
                  disabled={isSaving}
                  style={[
                    styles.saveBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: isSaving ? 0.6 : 1,
                    },
                  ]}
                >
                  <Check size={18} color="#FFFFFF" strokeWidth={2} />
                  <Text style={styles.saveBtnText}>
                    {isSaving ? "..." : t.save}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        <Divider spacing="lg" />

        {/* APPEARANCE */}
        <SectionTitle title={t.settings.appearance} colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionItem}>
            <View style={styles.sectionItemHeader}>
              {isDark ? (
                <Moon size={20} color={colors.primary} strokeWidth={2} />
              ) : (
                <Sun size={20} color={colors.primary} strokeWidth={2} />
              )}
              <Text
                style={[styles.sectionItemLabel, { color: colors.textPrimary }]}
              >
                {t.settings.theme}
              </Text>
            </View>
            <ThemeSegmentedControl />
          </View>
          <View
            style={[styles.dividerInner, { backgroundColor: colors.separator }]}
          />
          <View style={styles.sectionItem}>
            <View style={styles.sectionItemHeader}>
              <Palette size={20} color={colors.primary} strokeWidth={2} />
              <Text
                style={[styles.sectionItemLabel, { color: colors.textPrimary }]}
              >
                {t.settings.colorPalette}
              </Text>
            </View>
            <PaletteSelector />
          </View>
        </View>

        <Divider spacing="lg" />

        {/* SETTINGS */}
        <SectionTitle title={t.settings.title} colors={colors} />
        <View style={[styles.menuSection, { backgroundColor: colors.surface }]}>
          <MenuItem
            icon={Bell}
            label={t.settings.notifications}
            onPress={() => Alert.alert(t.settings.notifications, "Coming soon")}
            colors={colors}
          />
          <MenuSeparator colors={colors} />
          <MenuItem
            icon={Lock}
            label={t.settings.privacy}
            onPress={() => Alert.alert(t.settings.privacy, "Coming soon")}
            colors={colors}
          />
          <MenuSeparator colors={colors} />
          <MenuItem
            icon={Shield}
            label={
              t.settings.title.includes("Paramètres") ? "Sécurité" : "Security"
            }
            onPress={() => Alert.alert("Security", "Coming soon")}
            colors={colors}
          />
          <MenuSeparator colors={colors} />
          <MenuItem
            icon={Globe}
            label={t.settings.language}
            subtitle={language === "fr" ? "Français" : "English"}
            onPress={handleLanguageChange}
            colors={colors}
          />
        </View>

        <Divider spacing="lg" />

        {/* HELP */}
        <SectionTitle
          title={
            t.settings.title.includes("Paramètres")
              ? "Aide & Informations"
              : "Help & Info"
          }
          colors={colors}
        />
        <View style={[styles.menuSection, { backgroundColor: colors.surface }]}>
          <MenuItem
            icon={HelpCircle}
            label={t.settings.help}
            onPress={() => Alert.alert(t.settings.help, "Coming soon")}
            colors={colors}
          />
          <MenuSeparator colors={colors} />
          <MenuItem
            icon={Info}
            label={t.settings.about}
            subtitle={`${t.settings.version} 1.0.0`}
            onPress={() =>
              Alert.alert(
                t.appName,
                `${t.settings.version} 1.0.0\n${t.appTagline}`,
              )
            }
            colors={colors}
          />
        </View>

        <Divider spacing="lg" />

        {/* LOGOUT */}
        <View style={[styles.menuSection, { backgroundColor: colors.surface }]}>
          <MenuItem
            icon={LogOut}
            label={t.auth.logout}
            onPress={handleSignOut}
            variant="danger"
            colors={colors}
          />
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      <ImageSourcePicker
        visible={showImagePicker}
        onSelect={handleImageSourceSelect}
        onClose={() => setShowImagePicker(false)}
        title={t.profile.changePhoto}
      />
    </View>
  );
}

// ── Sub-components ──

function SectionTitle({
  title,
  colors,
}: {
  title: string;
  colors: Record<string, any>;
}) {
  return (
    <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
      {title}
    </Text>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  colors,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  colors: Record<string, any>;
}) {
  return (
    <View style={[styles.infoRow, { backgroundColor: colors.surfaceHover }]}>
      <Icon size={16} color={colors.textTertiary} strokeWidth={2} />
      <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>
        {label}
      </Text>
      <Text
        style={[styles.infoValue, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  colors,
  multiline,
  counter,
  autoFocus,
  autoCapitalize,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  maxLength?: number;
  colors: Record<string, any>;
  multiline?: boolean;
  counter?: boolean;
  autoFocus?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "phone-pad" | "email-address";
}) {
  return (
    <View>
      <Text style={[styles.editLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <TextInput
        style={[
          styles.editInput,
          {
            backgroundColor: colors.surfaceHover,
            color: colors.textPrimary,
          },
          multiline && styles.editMultiline,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        maxLength={maxLength}
        multiline={multiline}
        autoFocus={autoFocus}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
      />
      {counter && maxLength && (
        <Text style={[styles.counter, { color: colors.textTertiary }]}>
          {value.length}/{maxLength}
        </Text>
      )}
    </View>
  );
}

function MenuItem({
  icon: Icon,
  label,
  subtitle,
  onPress,
  variant = "default",
  colors,
}: {
  icon: LucideIcon;
  label: string;
  subtitle?: string;
  onPress: () => void;
  variant?: "default" | "danger";
  colors: Record<string, any>;
}) {
  const iconColor = variant === "danger" ? colors.danger : colors.textSecondary;
  const textColor = variant === "danger" ? colors.danger : colors.textPrimary;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.6}
      style={styles.menuItem}
    >
      <View
        style={[
          styles.menuIcon,
          {
            backgroundColor:
              variant === "danger" ? `${colors.danger}10` : colors.surfaceHover,
          },
        ]}
      >
        <Icon size={18} color={iconColor} strokeWidth={2} />
      </View>
      <View style={styles.menuInfo}>
        <Text style={[styles.menuLabel, { color: textColor }]}>{label}</Text>
        {subtitle && (
          <Text style={[styles.menuSubtitle, { color: colors.textTertiary }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {variant !== "danger" && (
        <ChevronRight size={18} color={colors.textTertiary} strokeWidth={2} />
      )}
    </TouchableOpacity>
  );
}

function MenuSeparator({ colors }: { colors: Record<string, any> }) {
  return (
    <View style={[styles.menuSep, { backgroundColor: colors.separator }]} />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    borderBottomWidth: 0.5,
    paddingTop: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  headerTitle: { fontSize: 28, fontWeight: "800", letterSpacing: -0.8 },
  onlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
  onlineText: { fontSize: 12, fontWeight: "600" },
  progressWrap: { paddingHorizontal: 20, paddingTop: 8 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 },
  profileCard: { borderRadius: 24, padding: 24, alignItems: "center" },
  errorText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  displayName: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  username: { marginTop: 2, fontSize: 14, fontWeight: "500" },
  bio: { marginTop: 8, fontSize: 14, textAlign: "center", lineHeight: 20 },
  infoRows: { marginTop: 16, width: "100%", gap: 8 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  infoLabel: { fontSize: 12, fontWeight: "500" },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    textAlign: "right",
  },
  guestBadge: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  guestText: { fontSize: 13, fontWeight: "700" },
  editBtn: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
  },
  editBtnText: { fontSize: 14, fontWeight: "700" },
  createAccountBtn: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
  },
  createAccountText: { fontSize: 14, fontWeight: "700", color: "#FFFFFF" },
  editForm: { marginTop: 16, width: "100%", gap: 14 },
  editLabel: { fontSize: 13, fontWeight: "600", marginBottom: 6 },
  editInput: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
  },
  editMultiline: { minHeight: 80, textAlignVertical: "top" as const },
  counter: { fontSize: 11, textAlign: "right", marginTop: 4 },
  editActions: { flexDirection: "row", gap: 12, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  saveBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  saveBtnText: { fontWeight: "700", color: "#FFFFFF" },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingLeft: 4,
  },
  section: { borderRadius: 20, padding: 16 },
  sectionItem: { marginBottom: 8 },
  sectionItemHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  sectionItemLabel: { fontSize: 15, fontWeight: "600" },
  dividerInner: { height: 0.5, marginVertical: 8 },
  menuSection: { borderRadius: 20, overflow: "hidden" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuInfo: { flex: 1 },
  menuLabel: { fontSize: 15, fontWeight: "600" },
  menuSubtitle: { fontSize: 12, marginTop: 1 },
  menuSep: { height: 0.5, marginLeft: 68 },
});
