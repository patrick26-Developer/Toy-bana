// src/hooks/useLastSeen.ts
import { useI18n } from "@/i18n";
import { db } from "@/lib/db";
import { formatLastSeen } from "@/lib/utils";
import type { User } from "@/types";
import { useMemo } from "react";

interface UseLastSeenReturn {
  lastSeenText: string;
  isOnline: boolean;
}

export function useLastSeen(userId?: string): UseLastSeenReturn {
  const { language } = useI18n();

  const { data } = db.useQuery(
    userId ? { $users: { $: { where: { id: userId } } } } : null,
  );

  const targetUser = (data?.$users?.[0] as User | undefined) ?? null;

  const lastSeenText = useMemo((): string => {
    if (!targetUser) return "";
    if (targetUser.isOnline) return language === "fr" ? "en ligne" : "online";
    if (!targetUser.lastSeen) return "";
    return formatLastSeen(targetUser.lastSeen as number, language);
  }, [targetUser?.isOnline, targetUser?.lastSeen, language]);

  return {
    lastSeenText,
    isOnline: targetUser?.isOnline ?? false,
  };
}
