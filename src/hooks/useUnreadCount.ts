// src/hooks/useUnreadCount.ts
// ══════════════════════════════════════════════════════════════
// HOOK - Compteur de messages non lus (corrigé)
// ══════════════════════════════════════════════════════════════

import { db } from "@/lib/db";
import { useMemo } from "react";

interface UseUnreadCountReturn {
  unreadCount: number;
}

export function useUnreadCount(conversationId?: string): UseUnreadCountReturn {
  const { user } = db.useAuth();

  const { data: memberData } = db.useQuery(
    conversationId && user
      ? {
          members: {
            $: {
              where: {
                "conversation.id": conversationId,
                "user.id": user.id,
              },
            },
          },
        }
      : null,
  );

  const { data: messagesData } = db.useQuery(
    conversationId && user
      ? {
          messages: {
            $: {
              where: {
                "conversation.id": conversationId,
              },
              order: { createdAt: "desc" },
              limit: 100,
            },
            author: {},
          },
        }
      : null,
  );

  const unreadCount = useMemo((): number => {
    if (!user) return 0;

    const member = memberData?.members?.[0];
    const messages = messagesData?.messages ?? [];

    if (!member || messages.length === 0) return 0;

    const lastReadAt = member.lastReadAt
      ? new Date(member.lastReadAt as string | number).getTime()
      : 0;

    return messages.filter((msg) => {
      const msgTime =
        typeof msg.createdAt === "string"
          ? new Date(msg.createdAt).getTime()
          : (msg.createdAt as number);
      return msgTime > lastReadAt && msg.author?.id !== user.id;
    }).length;
  }, [user, memberData?.members, messagesData?.messages]);

  return { unreadCount };
}
