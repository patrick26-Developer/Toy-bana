// src/hooks/useGlobalPresence.ts
import { db } from "@/lib/db";
import type { GlobalPresence } from "@/types";
import { useMemo } from "react";

interface UseGlobalPresenceReturn {
  onlineCount: number;
}

export function useGlobalPresence(): UseGlobalPresenceReturn {
  const { user } = db.useAuth();

  const room = useMemo(() => db.room("global", "app-presence"), []);

  const defaultPresence: GlobalPresence = useMemo(
    () => ({
      userId: user?.id ?? "",
      name: user?.email?.split("@")[0] || "User",
      avatarUrl: "",
      status: "online",
    }),
    [user?.id, user?.email],
  );

  const { peers } = db.rooms.usePresence(room, {
    initialPresence: defaultPresence,
    keys: ["status"],
  });

  const onlineCount = useMemo(
    () => Object.values(peers).filter((p) => p.status === "online").length + 1,
    [peers],
  );

  return { onlineCount };
}
