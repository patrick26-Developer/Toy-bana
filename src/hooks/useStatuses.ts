// src/hooks/useStatuses.ts
import { db } from "@/lib/db";
import type { AnyTransaction, StatusItem, StatusType } from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo } from "react";

const STATUS_DURATION_MS = 24 * 60 * 60 * 1000; // 24h

interface UseStatusesReturn {
  myStatuses: StatusItem[];
  contactStatuses: Map<string, StatusItem[]>;
  isLoading: boolean;
  createTextStatus: (
    content: string,
    backgroundColor?: string,
  ) => Promise<string | null>;
  createMediaStatus: (
    mediaUrl: string,
    type: StatusType,
    caption?: string,
  ) => Promise<string | null>;
  deleteStatus: (statusId: string) => Promise<void>;
  viewStatus: (statusId: string) => Promise<void>;
}

export function useStatuses(contactUserIds: string[]): UseStatusesReturn {
  const { user } = db.useAuth();
  const now = Date.now();

  const { data, isLoading } = db.useQuery(
    user
      ? {
          statuses: {
            $: {
              where: { expiresAt: { $gt: now } },
              order: { createdAt: "desc" },
            },
            author: {},
            views: { viewer: {} },
          },
        }
      : null,
  );

  const allStatuses = useMemo((): StatusItem[] => {
    if (!data?.statuses || !user) return [];
    const contactSet = new Set(contactUserIds);

    return (data.statuses as Record<string, unknown>[])
      .filter((s) => {
        const author = s.author as Record<string, unknown> | undefined;
        const authorId = author?.id as string | undefined;
        return authorId === user.id || (authorId && contactSet.has(authorId));
      })
      .map((s): StatusItem => {
        const author = s.author as Record<string, unknown> | undefined;
        const views = (s.views ?? []) as Array<Record<string, unknown>>;

        return {
          id: s.id as string,
          type: s.type as StatusType,
          content: s.content as string | null | undefined,
          mediaUrl: s.mediaUrl as string | null | undefined,
          backgroundColor: s.backgroundColor as string | null | undefined,
          caption: s.caption as string | null | undefined,
          createdAt: s.createdAt as number,
          expiresAt: s.expiresAt as number,
          viewCount: (s.viewCount as number) ?? 0,
          author: {
            id: (author?.id as string) ?? "",
            email: (author?.email as string) ?? "",
            displayName: author?.displayName as string | null | undefined,
            avatarUrl: author?.avatarUrl as string | null | undefined,
          },
          isViewed: views.some((v) => {
            const viewer = v.viewer as Record<string, unknown> | undefined;
            return viewer?.id === user.id;
          }),
          isMine: (author?.id as string) === user.id,
        };
      });
  }, [data?.statuses, user?.id, contactUserIds]);

  const myStatuses = useMemo(
    () => allStatuses.filter((s) => s.isMine),
    [allStatuses],
  );

  const contactStatuses = useMemo(() => {
    const map = new Map<string, StatusItem[]>();
    for (const s of allStatuses) {
      if (s.isMine) continue;
      const existing = map.get(s.author.id) ?? [];
      existing.push(s);
      map.set(s.author.id, existing);
    }
    return map;
  }, [allStatuses]);

  const createTextStatus = useCallback(
    async (
      content: string,
      backgroundColor?: string,
    ): Promise<string | null> => {
      if (!user || !content.trim()) return null;
      const statusId = id();
      const createdNow = Date.now();
      await db.transact(
        db.tx.statuses[statusId]
          .update({
            type: "text" as StatusType,
            content: content.trim(),
            backgroundColor: backgroundColor || "#00A884",
            createdAt: createdNow,
            expiresAt: createdNow + STATUS_DURATION_MS,
            viewCount: 0,
          })
          .link({ author: user.id }),
      );
      return statusId;
    },
    [user],
  );

  const createMediaStatus = useCallback(
    async (
      mediaUrl: string,
      type: StatusType,
      caption?: string,
    ): Promise<string | null> => {
      if (!user) return null;
      const statusId = id();
      const createdNow = Date.now();
      await db.transact(
        db.tx.statuses[statusId]
          .update({
            type,
            mediaUrl,
            caption: caption?.trim(),
            createdAt: createdNow,
            expiresAt: createdNow + STATUS_DURATION_MS,
            viewCount: 0,
          })
          .link({ author: user.id }),
      );
      return statusId;
    },
    [user],
  );

  const deleteStatus = useCallback(async (statusId: string) => {
    await db.transact(db.tx.statuses[statusId].delete());
  }, []);

  const viewStatus = useCallback(
    async (statusId: string) => {
      if (!user) return;
      const status = allStatuses.find((s) => s.id === statusId);
      if (!status || status.isMine || status.isViewed) return;

      const viewId = id();
      const txns: AnyTransaction[] = [
        db.tx.statusViews[viewId].update({ viewedAt: Date.now() }).link({
          status: statusId,
          viewer: user.id,
        }) as AnyTransaction,
        db.tx.statuses[statusId].update({
          viewCount: (status.viewCount ?? 0) + 1,
        }) as AnyTransaction,
      ];

      await db.transact(txns);
    },
    [user, allStatuses],
  );

  return {
    myStatuses,
    contactStatuses,
    isLoading,
    createTextStatus,
    createMediaStatus,
    deleteStatus,
    viewStatus,
  };
}
