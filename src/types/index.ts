// src/types/index.ts
import type { InstaQLEntity } from "@instantdb/react-native";
import type { AppSchema } from "../../instant.schema";

// ══════════════════════════════════════════════════════════════
// TRANSACTION TYPE (réutilisé dans tous les hooks)
// ══════════════════════════════════════════════════════════════

export type { AnyTransaction } from "./transactions";

// ══════════════════════════════════════════════════════════════
// ENTITÉS BRUTES
// ══════════════════════════════════════════════════════════════

export type User = InstaQLEntity<AppSchema, "$users">;
export type DBFile = InstaQLEntity<AppSchema, "$files">;
export type Conversation = InstaQLEntity<AppSchema, "conversations">;
export type Message = InstaQLEntity<AppSchema, "messages">;
export type Member = InstaQLEntity<AppSchema, "members">;
export type Reaction = InstaQLEntity<AppSchema, "reactions">;
export type StarredMessage = InstaQLEntity<AppSchema, "starredMessages">;
export type Role = InstaQLEntity<AppSchema, "roles">;
export type Contact = InstaQLEntity<AppSchema, "contacts">;
export type SharedFile = InstaQLEntity<AppSchema, "sharedFiles">;
export type MessageReceipt = InstaQLEntity<AppSchema, "messageReceipts">;
export type Call = InstaQLEntity<AppSchema, "calls">;
export type CallParticipant = InstaQLEntity<AppSchema, "callParticipants">;
export type Status = InstaQLEntity<AppSchema, "statuses">;
export type StatusView = InstaQLEntity<AppSchema, "statusViews">;

// ══════════════════════════════════════════════════════════════
// ENTITÉS AVEC RELATIONS
// ══════════════════════════════════════════════════════════════

export type MessageWithAuthor = InstaQLEntity<
  AppSchema,
  "messages",
  { author: {} }
>;

export type MessageWithDetails = InstaQLEntity<
  AppSchema,
  "messages",
  {
    author: {};
    reactions: { user: {} };
    attachments: {};
    receipts: { recipient: {} };
    replyTo: { author: {} };
    stars: { user: {} };
  }
>;

export type ConversationWithMembers = InstaQLEntity<
  AppSchema,
  "conversations",
  { members: { user: {} }; creator: {} }
>;

export type ConversationWithDetails = InstaQLEntity<
  AppSchema,
  "conversations",
  {
    members: { user: {} };
    messages: { author: {} };
    creator: {};
    sharedFiles: { sender: {} };
    calls: { caller: {} };
  }
>;

export type MemberWithUser = InstaQLEntity<AppSchema, "members", { user: {} }>;

export type ContactWithUsers = InstaQLEntity<
  AppSchema,
  "contacts",
  { owner: {}; contact: {} }
>;

export type SharedFileWithDetails = InstaQLEntity<
  AppSchema,
  "sharedFiles",
  { file: {}; conversation: {}; sender: {}; message: {} }
>;

export type CallWithDetails = InstaQLEntity<
  AppSchema,
  "calls",
  { conversation: {}; caller: {}; participants: { user: {} } }
>;

export type StatusWithDetails = InstaQLEntity<
  AppSchema,
  "statuses",
  { author: {}; views: { viewer: {} } }
>;

// ══════════════════════════════════════════════════════════════
// TYPES UNIONS STRICTS
// ══════════════════════════════════════════════════════════════

export type UserStatus = "online" | "away" | "dnd" | "offline";

export type MessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "voice"
  | "document"
  | "system";

export type SharedFileType = "image" | "video" | "audio" | "voice" | "document";

export type MemberRole = "admin" | "member";

export type ContactStatus = "pending" | "accepted" | "blocked";

export type ContactAddedVia = "email" | "phone" | "qrcode" | "username";

export type ReceiptStatus = "sent" | "delivered" | "read";

export type CallType = "audio" | "video";

export type CallStatus =
  | "ringing"
  | "answered"
  | "ended"
  | "missed"
  | "declined"
  | "busy";

export type CallParticipantStatus =
  | "invited"
  | "ringing"
  | "joined"
  | "left"
  | "declined";

export type StatusType = "text" | "image" | "video";

export type ThemeMode = "light" | "dark" | "system";

export type PrivacySetting = "everyone" | "contacts" | "nobody";

export type SystemMessageAction =
  | "group_created"
  | "member_added"
  | "member_removed"
  | "member_left"
  | "admin_promoted"
  | "admin_demoted"
  | "group_name_changed"
  | "group_avatar_changed"
  | "group_description_changed"
  | "missed_call"
  | "call_ended";

// ══════════════════════════════════════════════════════════════
// INTERFACES PRESENCE (rooms)
// ══════════════════════════════════════════════════════════════

export interface ChatPresence {
  name: string;
  avatarUrl: string;
  isTyping: boolean;
  status: string;
  lastActive: number;
}

export interface GlobalPresence {
  userId: string;
  name: string;
  avatarUrl: string;
  status: string;
}

export interface CallPresence {
  name: string;
  avatarUrl: string;
  isMuted: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
}

// ══════════════════════════════════════════════════════════════
// INTERFACES TOPICS
// ══════════════════════════════════════════════════════════════

export interface LiveReactionEvent {
  emoji: string;
  messageId: string;
  x: number;
  y: number;
}

export interface NewMessageEvent {
  messageId: string;
  preview: string;
}

export interface CallSignalEvent {
  type: string;
  payload: Record<string, unknown>;
  from: string;
  to: string;
}

export interface CallEvent {
  type: string;
  userId: string;
}

// ══════════════════════════════════════════════════════════════
// INTERFACES UTILITAIRES (pour hooks et composants)
// ══════════════════════════════════════════════════════════════

export interface AuthorPreview {
  id: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}

export interface MessagePreview {
  id: string;
  content: string;
  type: string;
  createdAt: number;
  author?: AuthorPreview;
}

export interface MemberPreview {
  id: string;
  role: string;
  isMuted?: boolean | null;
  isPinned?: boolean | null;
  isArchived?: boolean | null;
  unreadCount?: number | null;
  user?: {
    id: string;
    email: string;
    displayName?: string | null;
    avatarUrl?: string | null;
    isOnline?: boolean | null;
    phoneNumber?: string | null;
    lastSeen?: number | null;
  };
}

export interface ConversationListItem {
  id: string;
  name?: string | null;
  description?: string | null;
  avatarUrl?: string | null;
  isGroup: boolean;
  createdAt: number;
  updatedAt: number;
  lastMessageContent?: string | null;
  lastMessageAuthor?: string | null;
  lastMessageAt?: number | null;
  lastMessageType?: string | null;
  groupSettings?: unknown;
  creator?: { id: string } | null;
  lastMessage: MessagePreview | null;
  otherMembers: MemberPreview[];
  currentMember: MemberPreview | null;
  displayName: string;
  displayAvatar: string | null;
  memberCount: number;
  isPinned: boolean;
  isMuted: boolean;
  isArchived: boolean;
  unreadCount: number;
}

export interface ContactEntry {
  contactEntryId: string;
  user: {
    id: string;
    email: string;
    displayName?: string | null;
    avatarUrl?: string | null;
    bio?: string | null;
    phoneNumber?: string | null;
    isOnline?: boolean | null;
    lastSeen?: number | null;
  } | null;
  addedVia?: string | null;
  acceptedAt?: number | null;
  createdAt?: number | null;
  blockedAt?: number | null;
}

export interface UserSearchResult {
  id: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  phoneNumber?: string | null;
  isOnline?: boolean | null;
  isAlreadyContact: boolean;
  isPendingSent: boolean;
  isPendingReceived: boolean;
}

export interface UploadResult {
  fileId: string;
  url: string;
  path: string;
}

export interface PickResult {
  uri: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
  duration?: number;
}

export interface GroupedReaction {
  emoji: string;
  count: number;
  users: Array<{ id: string; name: string }>;
  hasMyReaction: boolean;
}

export interface ReplyToData {
  id: string;
  content: string;
  type: string;
  authorName: string;
  authorId: string;
}

export interface CallHistoryItem {
  id: string;
  type: CallType;
  status: CallStatus;
  startedAt: number;
  duration?: number | null;
  isGroupCall: boolean;
  caller: AuthorPreview;
  conversationName: string;
  conversationAvatar?: string | null;
  participantCount: number;
  isMine: boolean;
}

export interface StatusItem {
  id: string;
  type: StatusType;
  content?: string | null;
  mediaUrl?: string | null;
  backgroundColor?: string | null;
  caption?: string | null;
  createdAt: number;
  expiresAt: number;
  viewCount: number;
  author: AuthorPreview;
  isViewed: boolean;
  isMine: boolean;
}

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primarySoft: string;
  primaryMuted: string;
  accent: string;
  gradient: readonly [string, string];
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceHover: string;
  surfaceGlass: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  border: string;
  borderLight: string;
  separator: string;
  overlay: string;
  skeleton: string;
  shimmer: string;
  success: string;
  successLight: string;
  danger: string;
  dangerLight: string;
  warning: string;
  warningLight: string;
  info: string;
  infoLight: string;
  chatBackground: string;
  chatPattern: string;
  bubbleSent: string;
  bubbleSentText: string;
  bubbleReceived: string;
  bubbleReceivedText: string;
  inputBackground: string;
  headerBackground: string;
  headerText: string;
  headerIcon: string;
  headerBorder: string;
  tabBarBackground: string;
  tabBarBorder: string;
  tabBarActive: string;
  tabBarInactive: string;
  online: string;
  offline: string;
  unreadBadge: string;
  receiptRead: string;
  receiptUnread: string;
  badge: string;
  badgeText: string;
  glassBg: string;
  glassBorder: string;
}
