// src/hooks/useChatPresence.ts
import { db } from "@/lib/db";
import type { ChatPresence } from "@/types";
import { useMemo } from "react";

interface OnlineMember {
  peerId: string;
  name: string;
}

interface UseChatPresenceReturn {
  onlineMembers: OnlineMember[];
  onlineCount: number;
  publishPresence: (data: Partial<ChatPresence>) => void;
}

const PLACEHOLDER_ROOM_ID = "__noop__";

export function useChatPresence(
  conversationId: string | undefined,
): UseChatPresenceReturn {
  const { user } = db.useAuth();

  const roomId = conversationId || PLACEHOLDER_ROOM_ID;
  const room = useMemo(() => db.room("chat", roomId), [roomId]);

  const defaultPresence: ChatPresence = useMemo(
    () => ({
      name: user?.email?.split("@")[0] || "User",
      avatarUrl: "",
      isTyping: false,
      status: "online",
      lastActive: Date.now(),
    }),
    [user?.email],
  );

  const result = db.rooms.usePresence(room, {
    initialPresence: defaultPresence,
    keys: ["status", "name", "isTyping"],
  });

  const isReal = !!conversationId;
  const activePeers = isReal ? result.peers : {};

  const onlineMembers = useMemo(
    (): OnlineMember[] =>
      Object.entries(activePeers)
        .filter(([, peer]) => peer.status === "online")
        .map(([peerId, peer]) => ({ peerId, name: peer.name || "User" })),
    [activePeers],
  );

  const publishPresence = useMemo(
    () => (isReal ? result.publishPresence : () => {}),
    [isReal, result.publishPresence],
  );

  return {
    onlineMembers,
    onlineCount: onlineMembers.length,
    publishPresence,
  };
}
