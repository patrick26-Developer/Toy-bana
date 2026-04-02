// src/hooks/useGroupManagement.ts
import { db } from "@/lib/db";
import type { AnyTransaction, MemberRole } from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback } from "react";

interface UseGroupManagementReturn {
  addMembers: (conversationId: string, userIds: string[]) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  promoteToAdmin: (memberId: string) => Promise<void>;
  demoteToMember: (memberId: string) => Promise<void>;
  leaveGroup: (conversationId: string) => Promise<void>;
  updateGroupName: (conversationId: string, name: string) => Promise<void>;
  updateGroupDescription: (
    conversationId: string,
    description: string,
  ) => Promise<void>;
  updateGroupAvatar: (
    conversationId: string,
    avatarUrl: string,
  ) => Promise<void>;
}

export function useGroupManagement(): UseGroupManagementReturn {
  const { user } = db.useAuth();

  const sendSystemMessage = useCallback(
    async (
      conversationId: string,
      action: string,
      metadata: Record<string, unknown>,
    ) => {
      if (!user) return;
      const msgId = id();
      await db.transact(
        db.tx.messages[msgId]
          .update({
            content: action,
            type: "system",
            createdAt: Date.now(),
            metadata: JSON.stringify({ action, by: user.id, ...metadata }),
          })
          .link({ conversation: conversationId, author: user.id }),
      );
    },
    [user],
  );

  const addMembers = useCallback(
    async (conversationId: string, userIds: string[]) => {
      if (!user || userIds.length === 0) return;
      const now = Date.now();
      const role: MemberRole = "member";

      const memberTxns: AnyTransaction[] = userIds.map((uid) => {
        const mid = id();
        return db.tx.members[mid]
          .update({ role, joinedAt: now, unreadCount: 0 })
          .link({
            conversation: conversationId,
            user: uid,
          }) as AnyTransaction;
      });

      // System messages for each added member
      const systemTxns: AnyTransaction[] = userIds.map((uid) => {
        const msgId = id();
        return db.tx.messages[msgId]
          .update({
            content: "member_added",
            type: "system",
            createdAt: now,
            metadata: JSON.stringify({
              action: "member_added",
              by: user.id,
              userId: uid,
            }),
          })
          .link({
            conversation: conversationId,
            author: user.id,
          }) as AnyTransaction;
      });

      await db.transact([...memberTxns, ...systemTxns]);
    },
    [user],
  );

  const removeMember = useCallback(async (memberId: string) => {
    await db.transact(db.tx.members[memberId].delete());
  }, []);

  const promoteToAdmin = useCallback(async (memberId: string) => {
    await db.transact(
      db.tx.members[memberId].update({ role: "admin" as MemberRole }),
    );
  }, []);

  const demoteToMember = useCallback(async (memberId: string) => {
    await db.transact(
      db.tx.members[memberId].update({ role: "member" as MemberRole }),
    );
  }, []);

  const leaveGroup = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      try {
        const { data } = await db.queryOnce({
          members: {
            $: {
              where: {
                "conversation.id": conversationId,
                "user.id": user.id,
              },
            },
          },
        });
        const member = data?.members?.[0];
        if (!member) return;

        await sendSystemMessage(conversationId, "member_left", {
          userId: user.id,
        });
        await db.transact(db.tx.members[member.id].delete());
      } catch (err) {
        console.error("Leave group error:", err);
      }
    },
    [user, sendSystemMessage],
  );

  const updateGroupName = useCallback(
    async (conversationId: string, name: string) => {
      if (!user || !name.trim()) return;
      const now = Date.now();

      const txns: AnyTransaction[] = [
        db.tx.conversations[conversationId].update({
          name: name.trim(),
          updatedAt: now,
        }) as AnyTransaction,
      ];
      await db.transact(txns);
      await sendSystemMessage(conversationId, "group_name_changed", {
        name: name.trim(),
      });
    },
    [user, sendSystemMessage],
  );

  const updateGroupDescription = useCallback(
    async (conversationId: string, description: string) => {
      await db.transact(
        db.tx.conversations[conversationId].update({
          description: description.trim(),
          updatedAt: Date.now(),
        }),
      );
    },
    [],
  );

  const updateGroupAvatar = useCallback(
    async (conversationId: string, avatarUrl: string) => {
      if (!user) return;
      await db.transact(
        db.tx.conversations[conversationId].update({
          avatarUrl,
          updatedAt: Date.now(),
        }),
      );
      await sendSystemMessage(conversationId, "group_avatar_changed", {});
    },
    [user, sendSystemMessage],
  );

  return {
    addMembers,
    removeMember,
    promoteToAdmin,
    demoteToMember,
    leaveGroup,
    updateGroupName,
    updateGroupDescription,
    updateGroupAvatar,
  };
}
