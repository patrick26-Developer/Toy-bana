// src/hooks/useConversations.ts
import { db } from "@/lib/db";
import type {
  AnyTransaction,
  ConversationListItem,
  MemberPreview,
  MemberRole,
  MessagePreview,
} from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo } from "react";

interface UseConversationsReturn {
  conversations: ConversationListItem[];
  pinnedConversations: ConversationListItem[];
  archivedConversations: ConversationListItem[];
  isLoading: boolean;
  error: unknown;
  createDM: (otherUserId: string) => Promise<string | null>;
  createGroup: (
    name: string,
    memberIds: string[],
    description?: string,
  ) => Promise<string | null>;
  deleteConversation: (conversationId: string) => Promise<void>;
  togglePin: (conversationId: string) => Promise<void>;
  toggleMute: (conversationId: string) => Promise<void>;
  toggleArchive: (conversationId: string) => Promise<void>;
  updateLastRead: (conversationId: string) => Promise<void>;
}

export function useConversations(): UseConversationsReturn {
  const { user } = db.useAuth();

  const { isLoading, data, error } = db.useQuery(
    user
      ? {
          conversations: {
            $: {
              where: { "members.user.id": user.id },
              order: { updatedAt: "desc" },
            },
            members: { user: {} },
            messages: {
              $: { order: { createdAt: "desc" } },
              author: {},
            },
            creator: {},
          },
        }
      : null,
  );

  const allConversations = useMemo((): ConversationListItem[] => {
    if (!data?.conversations || !user) return [];

    return data.conversations.map((convo): ConversationListItem => {
      // Take only the first message client-side
      const rawLast = convo.messages?.[0];
      const lastMessage: MessagePreview | null = rawLast
        ? {
            id: rawLast.id,
            content: rawLast.content,
            type: rawLast.type,
            createdAt: rawLast.createdAt as number,
            author: rawLast.author
              ? {
                  id: rawLast.author.id,
                  email: rawLast.author.email,
                  displayName: rawLast.author.displayName,
                  avatarUrl: rawLast.author.avatarUrl,
                }
              : undefined,
          }
        : null;

      const members: MemberPreview[] = (convo.members ?? []).map((m) => ({
        id: m.id,
        role: m.role,
        isMuted: m.isMuted,
        isPinned: m.isPinned,
        isArchived: m.isArchived,
        unreadCount: m.unreadCount,
        user: m.user
          ? {
              id: m.user.id,
              email: m.user.email,
              displayName: m.user.displayName,
              avatarUrl: m.user.avatarUrl,
              isOnline: m.user.isOnline,
              phoneNumber: m.user.phoneNumber,
              lastSeen: m.user.lastSeen as number | null | undefined,
            }
          : undefined,
      }));

      const currentMember = members.find((m) => m.user?.id === user.id) ?? null;
      const otherMembers = members.filter((m) => m.user?.id !== user.id);
      const firstOther = otherMembers[0]?.user;

      const displayName = convo.isGroup
        ? convo.name || "Unnamed group"
        : firstOther?.displayName || firstOther?.email?.split("@")[0] || "User";

      const displayAvatar = convo.isGroup
        ? (convo.avatarUrl ?? null)
        : (firstOther?.avatarUrl ?? null);

      return {
        id: convo.id,
        name: convo.name,
        description: convo.description,
        avatarUrl: convo.avatarUrl,
        isGroup: convo.isGroup,
        createdAt: convo.createdAt as number,
        updatedAt: convo.updatedAt as number,
        lastMessageContent: convo.lastMessageContent,
        lastMessageAuthor: convo.lastMessageAuthor,
        lastMessageAt: convo.lastMessageAt as number | null | undefined,
        lastMessageType: convo.lastMessageType,
        groupSettings: convo.groupSettings,
        creator: convo.creator ? { id: convo.creator.id } : null,
        lastMessage,
        otherMembers,
        currentMember,
        displayName,
        displayAvatar,
        memberCount: members.length,
        isPinned: currentMember?.isPinned ?? false,
        isMuted: currentMember?.isMuted ?? false,
        isArchived: currentMember?.isArchived ?? false,
        unreadCount: currentMember?.unreadCount ?? 0,
      };
    });
  }, [data?.conversations, user?.id]);

  const conversations = useMemo(
    () => allConversations.filter((c) => !c.isArchived),
    [allConversations],
  );

  const pinnedConversations = useMemo(
    () => conversations.filter((c) => c.isPinned),
    [conversations],
  );

  const archivedConversations = useMemo(
    () => allConversations.filter((c) => c.isArchived),
    [allConversations],
  );

  const findCurrentMemberId = useCallback(
    (conversationId: string): string | null => {
      const convo = allConversations.find((c) => c.id === conversationId);
      return convo?.currentMember?.id ?? null;
    },
    [allConversations],
  );

  const createDM = useCallback(
    async (otherUserId: string): Promise<string | null> => {
      if (!user || otherUserId === user.id) return null;

      const existing = allConversations.find(
        (c) =>
          !c.isGroup && c.otherMembers.some((m) => m.user?.id === otherUserId),
      );
      if (existing) return existing.id;

      const convoId = id();
      const m1 = id();
      const m2 = id();
      const now = Date.now();

      const txns: AnyTransaction[] = [
        db.tx.conversations[convoId]
          .update({ isGroup: false, createdAt: now, updatedAt: now })
          .link({ creator: user.id }) as AnyTransaction,
        db.tx.members[m1]
          .update({
            role: "admin" as MemberRole,
            joinedAt: now,
            unreadCount: 0,
          })
          .link({
            conversation: convoId,
            user: user.id,
          }) as AnyTransaction,
        db.tx.members[m2]
          .update({
            role: "member" as MemberRole,
            joinedAt: now,
            unreadCount: 0,
          })
          .link({
            conversation: convoId,
            user: otherUserId,
          }) as AnyTransaction,
      ];

      await db.transact(txns);
      return convoId;
    },
    [user, allConversations],
  );

  const createGroup = useCallback(
    async (
      name: string,
      memberIds: string[],
      description?: string,
    ): Promise<string | null> => {
      if (!user || !name.trim() || memberIds.length === 0) return null;

      const uniqueIds = [...new Set(memberIds)].filter(
        (mid) => mid !== user.id,
      );
      const convoId = id();
      const systemMsgId = id();
      const now = Date.now();

      const memberTxns: AnyTransaction[] = [user.id, ...uniqueIds].map(
        (uid) => {
          const mid = id();
          const role: MemberRole = uid === user.id ? "admin" : "member";
          return db.tx.members[mid]
            .update({ role, joinedAt: now, unreadCount: 0 })
            .link({ conversation: convoId, user: uid }) as AnyTransaction;
        },
      );

      const txns: AnyTransaction[] = [
        db.tx.conversations[convoId]
          .update({
            name: name.trim(),
            description: description?.trim() || null,
            isGroup: true,
            createdAt: now,
            updatedAt: now,
            lastMessageContent: "Group created",
            lastMessageType: "system",
            lastMessageAt: now,
          })
          .link({ creator: user.id }) as AnyTransaction,
        ...memberTxns,
        db.tx.messages[systemMsgId]
          .update({
            content: "group_created",
            type: "system",
            createdAt: now,
            metadata: JSON.stringify({
              action: "group_created",
              by: user.id,
            }),
          })
          .link({
            conversation: convoId,
            author: user.id,
          }) as AnyTransaction,
      ];

      await db.transact(txns);
      return convoId;
    },
    [user],
  );

  const deleteConversation = useCallback(
    async (conversationId: string): Promise<void> => {
      const memberId = findCurrentMemberId(conversationId);
      if (memberId) {
        await db.transact(db.tx.members[memberId].delete());
      }
    },
    [findCurrentMemberId],
  );

  const togglePin = useCallback(
    async (conversationId: string): Promise<void> => {
      const memberId = findCurrentMemberId(conversationId);
      if (!memberId) return;
      const convo = allConversations.find((c) => c.id === conversationId);
      await db.transact(
        db.tx.members[memberId].update({ isPinned: !convo?.isPinned }),
      );
    },
    [findCurrentMemberId, allConversations],
  );

  const toggleMute = useCallback(
    async (conversationId: string): Promise<void> => {
      const memberId = findCurrentMemberId(conversationId);
      if (!memberId) return;
      const convo = allConversations.find((c) => c.id === conversationId);
      await db.transact(
        db.tx.members[memberId].update({ isMuted: !convo?.isMuted }),
      );
    },
    [findCurrentMemberId, allConversations],
  );

  const toggleArchive = useCallback(
    async (conversationId: string): Promise<void> => {
      const memberId = findCurrentMemberId(conversationId);
      if (!memberId) return;
      const convo = allConversations.find((c) => c.id === conversationId);
      await db.transact(
        db.tx.members[memberId].update({ isArchived: !convo?.isArchived }),
      );
    },
    [findCurrentMemberId, allConversations],
  );

  const updateLastRead = useCallback(
    async (conversationId: string): Promise<void> => {
      const memberId = findCurrentMemberId(conversationId);
      if (!memberId) return;
      await db.transact(
        db.tx.members[memberId].update({
          lastReadAt: Date.now(),
          unreadCount: 0,
        }),
      );
    },
    [findCurrentMemberId],
  );

  return {
    conversations,
    pinnedConversations,
    archivedConversations,
    isLoading,
    error,
    createDM,
    createGroup,
    deleteConversation,
    togglePin,
    toggleMute,
    toggleArchive,
    updateLastRead,
  };
}
