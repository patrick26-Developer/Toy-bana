// src/hooks/useTypingIndicator.ts
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import type { ChatPresence } from "@/types";
import { useCallback, useEffect, useMemo, useRef } from "react";

const TYPING_TIMEOUT_MS = 2000;
const PLACEHOLDER_ROOM_ID = "__noop__";

interface TypingUser {
  peerId: string;
  name: string;
}

interface UseTypingIndicatorReturn {
  typingUsers: TypingUser[];
  typingText: string | null;
  startTyping: () => void;
  stopTyping: () => void;
}

export function useTypingIndicator(
  conversationId: string | undefined,
): UseTypingIndicatorReturn {
  const { user } = db.useAuth();
  const { t } = useI18n();
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    keys: ["isTyping", "name"],
  });

  const isReal = !!conversationId;
  const activePeers = isReal ? result.peers : {};

  const typingUsers = useMemo(
    (): TypingUser[] =>
      Object.entries(activePeers)
        .filter(([, peer]) => peer.isTyping)
        .map(([peerId, peer]) => ({ peerId, name: peer.name || "User" })),
    [activePeers],
  );

  const typingText = useMemo((): string | null => {
    if (typingUsers.length === 0) return null;
    if (typingUsers.length === 1)
      return `${typingUsers[0].name} ${t.conversations.typing}`;
    if (typingUsers.length === 2) {
      return `${typingUsers[0].name} & ${typingUsers[1].name} ${t.conversations.typingMultiple}`;
    }
    return `${typingUsers[0].name} & ${typingUsers.length - 1} ${t.conversations.typingMultiple}`;
  }, [typingUsers, t]);

  const startTyping = useCallback(() => {
    if (!isReal) return;
    result.publishPresence({ isTyping: true, lastActive: Date.now() });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      result.publishPresence({ isTyping: false });
    }, TYPING_TIMEOUT_MS);
  }, [isReal, result]);

  const stopTyping = useCallback(() => {
    if (!isReal) return;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    result.publishPresence({ isTyping: false });
  }, [isReal, result]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  return { typingUsers, typingText, startTyping, stopTyping };
}
