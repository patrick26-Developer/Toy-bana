// src/i18n/index.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { NativeModules, Platform } from "react-native";
import { en } from "./en";
import { fr } from "./fr";
export type Language = "fr" | "en";

export interface Translations {
  appName: string;
  appTagline: string;
  loading: string;
  error: string;
  retry: string;
  cancel: string;
  save: string;
  delete: string;
  confirm: string;
  search: string;
  done: string;
  next: string;
  back: string;
  close: string;
  edit: string;
  share: string;
  copy: string;
  ok: string;
  yes: string;
  no: string;
  or: string;

  auth: {
    welcome: string;
    welcomeSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    sendCode: string;
    codeLabel: string;
    codePlaceholder: string;
    codeHint: string;
    verifyCode: string;
    resendCode: string;
    resendIn: string;
    logout: string;
    logoutConfirm: string;
    invalidEmail: string;
    invalidCode: string;
    codeSent: string;
    continueWith: string;
  };

  tabs: {
    chats: string;
    contacts: string;
    status: string;
    calls: string;
    settings: string;
  };

  conversations: {
    title: string;
    empty: string;
    emptyDescription: string;
    newChat: string;
    newGroup: string;
    search: string;
    noResults: string;
    lastSeen: string;
    online: string;
    offline: string;
    typing: string;
    typingMultiple: string;
    photo: string;
    video: string;
    audio: string;
    voice: string;
    document: string;
    deletedMessage: string;
    you: string;
    yesterday: string;
    justNow: string;
    minutesAgo: string;
    hoursAgo: string;
  };

  chat: {
    messagePlaceholder: string;
    send: string;
    reply: string;
    forward: string;
    deleteMessage: string;
    deleteForEveryone: string;
    editMessage: string;
    copyMessage: string;
    edited: string;
    gallery: string;
    camera: string;
    documentPicker: string;
    attachFile: string;
    choosePhoto: string;
    takePhoto: string;
    uploadError: string;
    fileTooLarge: string;
    noMessages: string;
    noMessagesDescription: string;
    sent: string;
    delivered: string;
    read: string;
  };

  contacts: {
    title: string;
    empty: string;
    emptyDescription: string;
    addContact: string;
    searchUser: string;
    searchPlaceholder: string;
    pendingReceived: string;
    pendingSent: string;
    blocked: string;
    accept: string;
    reject: string;
    block: string;
    unblock: string;
    remove: string;
    removeConfirm: string;
    alreadyContact: string;
    pendingRequest: string;
    requestSent: string;
    addedVia: string;
    noResults: string;
  };

  profile: {
    title: string;
    editProfile: string;
    displayName: string;
    displayNamePlaceholder: string;
    username: string;
    usernamePlaceholder: string;
    bio: string;
    bioPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    email: string;
    changePhoto: string;
    removePhoto: string;
    saved: string;
    memberSince: string;
  };

  settings: {
    title: string;
    appearance: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    colorPalette: string;
    language: string;
    notifications: string;
    privacy: string;
    storage: string;
    help: string;
    about: string;
    version: string;
    rateApp: string;
    termsOfService: string;
    privacyPolicy: string;
    deleteAccount: string;
    deleteAccountConfirm: string;
  };

  status: {
    title: string;
    myStatus: string;
    recentUpdates: string;
    viewedUpdates: string;
    tapToAdd: string;
    noStatus: string;
    viewedBy: string;
  };

  calls: {
    title: string;
    empty: string;
    emptyDescription: string;
    incoming: string;
    outgoing: string;
    missed: string;
    audioCall: string;
    videoCall: string;
  };

  groups: {
    createGroup: string;
    groupName: string;
    groupNamePlaceholder: string;
    description: string;
    descriptionPlaceholder: string;
    addMembers: string;
    selectMembers: string;
    membersCount: string;
    admin: string;
    member: string;
    leaveGroup: string;
    leaveConfirm: string;
    groupInfo: string;
    muteNotifications: string;
    media: string;
  };

  errors: {
    network: string;
    unknown: string;
    permissionCamera: string;
    permissionGallery: string;
    fileTooLarge: string;
    uploadFailed: string;
    messageEmpty: string;
    userNotFound: string;
    alreadyExists: string;
  };
}

const TRANSLATIONS: Record<Language, Translations> = { fr, en };
const LANG_KEY = "@toyebana/language";

function getDeviceLanguage(): Language {
  try {
    const locale =
      Platform.OS === "ios"
        ? NativeModules.SettingsManager?.settings?.AppleLocale ||
          NativeModules.SettingsManager?.settings?.AppleLanguages?.[0]
        : NativeModules.I18nManager?.localeIdentifier;

    if (locale?.startsWith("fr")) return "fr";
    return "en";
  } catch {
    return "fr";
  }
}

interface I18nContextValue {
  language: Language;
  t: Translations;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getDeviceLanguage());
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        if (saved === "fr" || saved === "en") {
          setLanguageState(saved);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANG_KEY, lang).catch(() => {});
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "fr" ? "en" : "fr");
  }, [language, setLanguage]);

  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value = useMemo(
    () => ({ language, t, setLanguage, toggleLanguage }),
    [language, t, setLanguage, toggleLanguage],
  );

  if (!isLoaded) return null;

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n() must be used within <I18nProvider>");
  }
  return context;
}
