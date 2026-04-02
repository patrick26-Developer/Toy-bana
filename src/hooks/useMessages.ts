// src/hooks/useMessages.ts
import { db } from "@/lib/db";
import { generateStoragePath, uriToBlob } from "@/lib/utils";
import type {
  AnyTransaction,
  GroupedReaction,
  MessageType,
  MessageWithDetails,
  ReplyToData,
  SharedFileType,
} from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo } from "react";

interface UseMessagesReturn {
  messages: MessageWithDetails[];
  isLoading: boolean;
  error: unknown;
  sendMessage: (
    content: string,
    type?: MessageType,
    replyToId?: string,
  ) => Promise<string | null>;
  sendFileMessage: (file: {
    uri: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    type: SharedFileType;
    width?: number;
    height?: number;
    duration?: number;
    waveform?: number[];
  }) => Promise<string | null>;
  editMessage: (messageId: string, newContent: string) => Promise<void>;
  deleteMessage: (messageId: string, forEveryone?: boolean) => Promise<void>;
  forwardMessage: (
    messageId: string,
    targetConversationId: string,
  ) => Promise<string | null>;
  addReaction: (messageId: string, emoji: string) => Promise<void>;
  removeReaction: (reactionId: string) => Promise<void>;
  toggleStar: (messageId: string) => Promise<void>;
  getGroupedReactions: (message: MessageWithDetails) => GroupedReaction[];
  getReplyData: (message: MessageWithDetails) => ReplyToData | null;
  currentUserId: string | null;
}

export function useMessages(
  conversationId: string | undefined,
): UseMessagesReturn {
  const { user } = db.useAuth();

  const { isLoading, data, error } = db.useQuery(
    conversationId
      ? {
          messages: {
            $: {
              where: { "conversation.id": conversationId },
              order: { createdAt: "desc" },
              limit: 50,
            },
            author: {},
            reactions: { user: {} },
            attachments: {},
            receipts: { recipient: {} },
            replyTo: { author: {} },
            stars: { user: {} },
          },
        }
      : null,
  );

  const messages = useMemo((): MessageWithDetails[] => {
    return [...(data?.messages ?? [])].reverse() as MessageWithDetails[];
  }, [data?.messages]);

  const buildConversationUpdate = useCallback(
    (content: string, type: string): AnyTransaction[] => {
      if (!conversationId || !user) return [];
      const now = Date.now();
      return [
        db.tx.conversations[conversationId].update({
          updatedAt: now,
          lastMessageContent: content.substring(0, 100),
          lastMessageAuthor: user.email?.split("@")[0] || "User",
          lastMessageAt: now,
          lastMessageType: type,
        }) as AnyTransaction,
      ];
    },
    [conversationId, user],
  );

  const incrementUnreadForOthers = useCallback(async () => {
    if (!conversationId || !user) return;
    try {
      const { data: membersData } = await db.queryOnce({
        members: {
          $: { where: { "conversation.id": conversationId } },
          user: {},
        },
      });
      const otherMembers = (membersData?.members ?? []).filter(
        (m) => m.user?.id !== user.id,
      );
      if (otherMembers.length > 0) {
        const txns: AnyTransaction[] = otherMembers.map(
          (m) =>
            db.tx.members[m.id].update({
              unreadCount: (m.unreadCount ?? 0) + 1,
            }) as AnyTransaction,
        );
        await db.transact(txns);
      }
    } catch {
      // Silencieux
    }
  }, [conversationId, user]);

  const sendMessage = useCallback(
    async (
      content: string,
      type: MessageType = "text",
      replyToId?: string,
    ): Promise<string | null> => {
      if (!user || !conversationId || !content.trim()) return null;

      const messageId = id();
      const now = Date.now();
      const trimmed = content.trim();

      const txns: AnyTransaction[] = [
        db.tx.messages[messageId]
          .update({ content: trimmed, type, createdAt: now })
          .link({
            conversation: conversationId,
            author: user.id,
          }) as AnyTransaction,
        ...buildConversationUpdate(trimmed, type),
      ];

      if (replyToId) {
        txns.push(
          db.tx.messages[messageId].link({
            replyTo: replyToId,
          }) as AnyTransaction,
        );
      }

      await db.transact(txns);
      incrementUnreadForOthers();
      return messageId;
    },
    [user, conversationId, buildConversationUpdate, incrementUnreadForOthers],
  );

  const sendFileMessage = useCallback(
    async (file: {
      uri: string;
      fileName: string;
      mimeType: string;
      fileSize: number;
      type: SharedFileType;
      width?: number;
      height?: number;
      duration?: number;
      waveform?: number[];
    }): Promise<string | null> => {
      if (!user || !conversationId) return null;

      try {
        const storagePath = generateStoragePath(
          user.id,
          `chat/${conversationId}`,
          file.fileName,
        );
        const blob = await uriToBlob(file.uri);
        const fileObj = new File([blob], file.fileName, {
          type: file.mimeType,
        });
        await db.storage.uploadFile(storagePath, fileObj, {
          contentType: file.mimeType,
        });

        const { data: fileData } = await db.queryOnce({
          $files: { $: { where: { path: storagePath } } },
        });
        const uploaded = fileData?.$files?.[0];
        if (!uploaded?.url || !uploaded?.id) throw new Error("File not found");

        const messageId = id();
        const sharedFileId = id();
        const now = Date.now();
        const preview = getFilePreview(file.type);

        const txns: AnyTransaction[] = [
          db.tx.messages[messageId]
            .update({
              content: uploaded.url,
              type: file.type,
              createdAt: now,
              mimeType: file.mimeType,
              fileName: file.fileName,
              fileSize: file.fileSize,
              duration: file.duration,
              metadata: JSON.stringify({
                width: file.width,
                height: file.height,
              }),
            })
            .link({
              conversation: conversationId,
              author: user.id,
              attachments: uploaded.id,
            }) as AnyTransaction,
          db.tx.sharedFiles[sharedFileId]
            .update({
              type: file.type,
              fileName: file.fileName,
              fileSize: file.fileSize,
              mimeType: file.mimeType,
              width: file.width ?? 0,
              height: file.height ?? 0,
              duration: file.duration,
              downloadUrl: uploaded.url,
              createdAt: now,
            })
            .link({
              file: uploaded.id,
              conversation: conversationId,
              sender: user.id,
              message: messageId,
            }) as AnyTransaction,
          ...buildConversationUpdate(preview, file.type),
        ];

        await db.transact(txns);
        incrementUnreadForOthers();
        return messageId;
      } catch (err) {
        console.error("Send file message error:", err);
        return null;
      }
    },
    [user, conversationId, buildConversationUpdate, incrementUnreadForOthers],
  );

  const editMessage = useCallback(
    async (messageId: string, newContent: string): Promise<void> => {
      if (!newContent.trim()) return;
      await db.transact(
        db.tx.messages[messageId].update({
          content: newContent.trim(),
          editedAt: Date.now(),
        }),
      );
    },
    [],
  );

  const deleteMessage = useCallback(
    async (messageId: string, forEveryone = false): Promise<void> => {
      if (forEveryone) {
        await db.transact(
          db.tx.messages[messageId].update({
            content: "",
            isDeleted: true,
            deletedForEveryone: true,
          }),
        );
      } else {
        await db.transact(
          db.tx.messages[messageId].update({ isDeleted: true }),
        );
      }
    },
    [],
  );

  const forwardMessage = useCallback(
    async (
      messageId: string,
      targetConversationId: string,
    ): Promise<string | null> => {
      if (!user) return null;
      const original = messages.find((m) => m.id === messageId);
      if (!original) return null;

      const newMsgId = id();
      const now = Date.now();

      const txns: AnyTransaction[] = [
        db.tx.messages[newMsgId]
          .update({
            content: original.content,
            type: original.type,
            createdAt: now,
            forwardedFrom: messageId,
            mimeType: original.mimeType,
            fileName: original.fileName,
            fileSize: original.fileSize,
            duration: original.duration,
          })
          .link({
            conversation: targetConversationId,
            author: user.id,
          }) as AnyTransaction,
        db.tx.conversations[targetConversationId].update({
          updatedAt: now,
          lastMessageContent: original.content.substring(0, 100),
          lastMessageAuthor: user.email?.split("@")[0] || "User",
          lastMessageAt: now,
          lastMessageType: original.type,
        }) as AnyTransaction,
      ];

      await db.transact(txns);
      return newMsgId;
    },
    [user, messages],
  );

  const addReaction = useCallback(
    async (messageId: string, emoji: string): Promise<void> => {
      if (!user) return;
      const msg = messages.find((m) => m.id === messageId);
      const existing = msg?.reactions?.find(
        (r) => r.emoji === emoji && r.user?.id === user.id,
      );
      if (existing) {
        await db.transact(db.tx.reactions[existing.id].delete());
        return;
      }
      const reactionId = id();
      await db.transact(
        db.tx.reactions[reactionId]
          .update({ emoji, createdAt: Date.now() })
          .link({ message: messageId, user: user.id }),
      );
    },
    [user, messages],
  );

  const removeReaction = useCallback(
    async (reactionId: string): Promise<void> => {
      await db.transact(db.tx.reactions[reactionId].delete());
    },
    [],
  );

  const toggleStar = useCallback(
    async (messageId: string): Promise<void> => {
      if (!user) return;
      const msg = messages.find((m) => m.id === messageId);
      const stars = (msg?.stars ?? []) as Array<{
        id: string;
        user?: { id: string } | null;
      }>;
      const existing = stars.find((s) => s.user?.id === user.id);

      if (existing) {
        await db.transact(db.tx.starredMessages[existing.id].delete());
      } else {
        const starId = id();
        await db.transact(
          db.tx.starredMessages[starId]
            .update({ createdAt: Date.now() })
            .link({ message: messageId, user: user.id }),
        );
      }
    },
    [user, messages],
  );

  const getGroupedReactions = useCallback(
    (message: MessageWithDetails): GroupedReaction[] => {
      const reactions = message.reactions ?? [];
      const grouped = new Map<string, GroupedReaction>();

      for (const r of reactions) {
        const userName =
          r.user?.displayName || r.user?.email?.split("@")[0] || "User";
        const userId = r.user?.id ?? "";
        const existing = grouped.get(r.emoji);

        if (existing) {
          existing.count++;
          existing.users.push({ id: userId, name: userName });
          if (userId === user?.id) existing.hasMyReaction = true;
        } else {
          grouped.set(r.emoji, {
            emoji: r.emoji,
            count: 1,
            users: [{ id: userId, name: userName }],
            hasMyReaction: userId === user?.id,
          });
        }
      }

      return Array.from(grouped.values());
    },
    [user?.id],
  );

  const getReplyData = useCallback(
    (message: MessageWithDetails): ReplyToData | null => {
      const reply = message.replyTo;
      if (!reply) return null;
      return {
        id: reply.id,
        content: reply.content,
        type: reply.type,
        authorName:
          reply.author?.displayName ||
          reply.author?.email?.split("@")[0] ||
          "User",
        authorId: reply.author?.id ?? "",
      };
    },
    [],
  );

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    sendFileMessage,
    editMessage,
    deleteMessage,
    forwardMessage,
    addReaction,
    removeReaction,
    toggleStar,
    getGroupedReactions,
    getReplyData,
    currentUserId: user?.id ?? null,
  };
}

function getFilePreview(type: SharedFileType): string {
  const map: Record<SharedFileType, string> = {
    image: "📷 Photo",
    video: "🎥 Video",
    audio: "🎵 Audio",
    voice: "🎤 Voice",
    document: "📄 Document",
  };
  return map[type];
}
