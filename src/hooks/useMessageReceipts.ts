// src/hooks/useMessageReceipts.ts
import { db } from "@/lib/db";
import type { AnyTransaction, ReceiptStatus } from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo } from "react";

interface UseMessageReceiptsReturn {
  getMessageStatus: (messageId: string, authorId: string) => ReceiptStatus;
  markAsDelivered: (messageIds: string[]) => Promise<void>;
  markAsRead: (messageIds: string[]) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export function useMessageReceipts(
  conversationId: string | undefined,
): UseMessageReceiptsReturn {
  const { user } = db.useAuth();

  const { data: receiptsData } = db.useQuery(
    conversationId && user
      ? {
          messageReceipts: {
            $: { where: { "message.conversation.id": conversationId } },
            message: {},
            recipient: {},
          },
        }
      : null,
  );

  const { data: membersData } = db.useQuery(
    conversationId
      ? {
          members: {
            $: { where: { "conversation.id": conversationId } },
            user: {},
          },
        }
      : null,
  );

  const receiptsMap = useMemo(() => {
    const map = new Map<string, Map<string, string>>();
    for (const r of receiptsData?.messageReceipts ?? []) {
      const msgId = (r as any).message?.id as string | undefined;
      const recipientId = (r as any).recipient?.id as string | undefined;
      if (!msgId || !recipientId) continue;
      if (!map.has(msgId)) map.set(msgId, new Map());
      map.get(msgId)!.set(recipientId, r.status);
    }
    return map;
  }, [receiptsData?.messageReceipts]);

  const otherMemberIds = useMemo(
    () =>
      (membersData?.members ?? [])
        .map((m) => (m as any).user?.id as string | undefined)
        .filter((uid): uid is string => !!uid && uid !== user?.id),
    [membersData?.members, user?.id],
  );

  const getMessageStatus = useCallback(
    (messageId: string, authorId: string): ReceiptStatus => {
      if (authorId !== user?.id) return "read";
      if (otherMemberIds.length === 0) return "sent";

      const msgReceipts = receiptsMap.get(messageId);
      if (!msgReceipts) return "sent";

      const allRead = otherMemberIds.every(
        (uid) => msgReceipts.get(uid) === "read",
      );
      if (allRead) return "read";

      const allDelivered = otherMemberIds.every((uid) => {
        const s = msgReceipts.get(uid);
        return s === "delivered" || s === "read";
      });
      if (allDelivered) return "delivered";

      return "sent";
    },
    [user?.id, receiptsMap, otherMemberIds],
  );

  const markAsDelivered = useCallback(
    async (messageIds: string[]) => {
      if (!user || messageIds.length === 0) return;

      const existingSet = new Set(
        (receiptsData?.messageReceipts ?? [])
          .filter((r) => (r as any).recipient?.id === user.id)
          .map((r) => (r as any).message?.id as string),
      );

      const newIds = messageIds.filter((mid) => !existingSet.has(mid));
      if (newIds.length === 0) return;

      const txns: AnyTransaction[] = newIds.map((messageId) => {
        const receiptId = id();
        return db.tx.messageReceipts[receiptId]
          .update({
            status: "delivered" as ReceiptStatus,
            deliveredAt: Date.now(),
          })
          .link({
            message: messageId,
            recipient: user.id,
          }) as AnyTransaction;
      });

      await db.transact(txns);
    },
    [user, receiptsData?.messageReceipts],
  );

  const markAsRead = useCallback(
    async (messageIds: string[]) => {
      if (!user || messageIds.length === 0) return;
      const existingReceipts = receiptsData?.messageReceipts ?? [];
      const now = Date.now();

      const txns: AnyTransaction[] = [];

      for (const messageId of messageIds) {
        const existing = existingReceipts.find(
          (r) =>
            (r as any).message?.id === messageId &&
            (r as any).recipient?.id === user.id,
        );

        if (existing) {
          if (existing.status !== "read") {
            txns.push(
              db.tx.messageReceipts[existing.id].update({
                status: "read" as ReceiptStatus,
                readAt: now,
              }) as AnyTransaction,
            );
          }
        } else {
          const receiptId = id();
          txns.push(
            db.tx.messageReceipts[receiptId]
              .update({
                status: "read" as ReceiptStatus,
                deliveredAt: now,
                readAt: now,
              })
              .link({
                message: messageId,
                recipient: user.id,
              }) as AnyTransaction,
          );
        }
      }

      if (txns.length > 0) await db.transact(txns);
    },
    [user, receiptsData?.messageReceipts],
  );

  const markAllAsRead = useCallback(async () => {
    if (!user || !conversationId) return;
    try {
      const { data } = await db.queryOnce({
        messages: {
          $: {
            where: { "conversation.id": conversationId },
            order: { createdAt: "desc" },
            limit: 100,
          },
          author: {},
        },
      });

      const unreadIds = (data?.messages ?? [])
        .filter((m) => (m as any).author?.id !== user.id)
        .map((m) => m.id);

      if (unreadIds.length > 0) {
        await markAsRead(unreadIds);
      }

      // Update member lastReadAt
      const { data: memberData } = await db.queryOnce({
        members: {
          $: {
            where: {
              "conversation.id": conversationId,
              "user.id": user.id,
            },
          },
        },
      });

      const member = memberData?.members?.[0];
      if (member) {
        await db.transact(
          db.tx.members[member.id].update({
            lastReadAt: Date.now(),
            unreadCount: 0,
          }),
        );
      }
    } catch (err) {
      console.error("markAllAsRead error:", err);
    }
  }, [user, conversationId, markAsRead]);

  return { getMessageStatus, markAsDelivered, markAsRead, markAllAsRead };
}
