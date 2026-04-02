// src/hooks/useCalls.ts
import { db } from "@/lib/db";
import type {
    AnyTransaction,
    CallHistoryItem,
    CallParticipantStatus,
    CallStatus,
    CallType,
} from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo } from "react";

interface UseCallsReturn {
  callHistory: CallHistoryItem[];
  isLoading: boolean;
  initiateCall: (
    conversationId: string,
    type: CallType,
  ) => Promise<string | null>;
  answerCall: (callId: string) => Promise<void>;
  endCall: (callId: string) => Promise<void>;
  declineCall: (callId: string) => Promise<void>;
}

export function useCalls(): UseCallsReturn {
  const { user } = db.useAuth();

  const { data, isLoading } = db.useQuery(
    user
      ? {
          calls: {
            $: { order: { startedAt: "desc" }, limit: 50 },
            caller: {},
            conversation: { members: { user: {} } },
            participants: { user: {} },
          },
        }
      : null,
  );

  const callHistory = useMemo((): CallHistoryItem[] => {
    if (!data?.calls || !user) return [];

    return (data.calls as Record<string, unknown>[])
      .filter((call) => {
        const conv = call.conversation as Record<string, unknown> | undefined;
        const members = (conv?.members ?? []) as Array<Record<string, unknown>>;
        const memberUserIds = members.map(
          (m) => (m.user as Record<string, unknown> | undefined)?.id,
        );
        return memberUserIds.includes(user.id);
      })
      .map((call): CallHistoryItem => {
        const conv = call.conversation as Record<string, unknown> | undefined;
        const caller = call.caller as Record<string, unknown> | undefined;
        const participants = (call.participants ?? []) as Array<
          Record<string, unknown>
        >;
        const members = (conv?.members ?? []) as Array<Record<string, unknown>>;
        const isGroup = (conv?.isGroup as boolean) ?? false;

        const otherMember = members.find((m) => {
          const u = m.user as Record<string, unknown> | undefined;
          return u?.id !== user.id;
        });
        const otherUser = otherMember?.user as
          | Record<string, unknown>
          | undefined;

        const convName = isGroup
          ? (conv?.name as string) || "Group"
          : (otherUser?.displayName as string) ||
            (otherUser?.email as string)?.split("@")[0] ||
            "User";

        return {
          id: call.id as string,
          type: call.type as CallType,
          status: call.status as CallStatus,
          startedAt: call.startedAt as number,
          duration: call.duration as number | null | undefined,
          isGroupCall: (call.isGroupCall as boolean) ?? false,
          caller: {
            id: (caller?.id as string) ?? "",
            email: (caller?.email as string) ?? "",
            displayName: caller?.displayName as string | null | undefined,
            avatarUrl: caller?.avatarUrl as string | null | undefined,
          },
          conversationName: convName,
          conversationAvatar: isGroup
            ? (conv?.avatarUrl as string | null | undefined)
            : (otherUser?.avatarUrl as string | null | undefined),
          participantCount: participants.length,
          isMine: (caller?.id as string) === user.id,
        };
      });
  }, [data?.calls, user?.id]);

  const initiateCall = useCallback(
    async (conversationId: string, type: CallType): Promise<string | null> => {
      if (!user) return null;
      const callId = id();
      const participantId = id();
      const now = Date.now();

      const txns: AnyTransaction[] = [
        db.tx.calls[callId]
          .update({
            type,
            status: "ringing" as CallStatus,
            startedAt: now,
            isGroupCall: false,
          })
          .link({
            conversation: conversationId,
            caller: user.id,
          }) as AnyTransaction,
        db.tx.callParticipants[participantId]
          .update({
            status: "joined" as CallParticipantStatus,
            joinedAt: now,
            isMuted: false,
            isVideoOn: type === "video",
          })
          .link({
            call: callId,
            user: user.id,
          }) as AnyTransaction,
      ];

      await db.transact(txns);
      return callId;
    },
    [user],
  );

  const answerCall = useCallback(
    async (callId: string) => {
      if (!user) return;
      const participantId = id();
      const now = Date.now();

      const txns: AnyTransaction[] = [
        db.tx.calls[callId].update({
          status: "answered" as CallStatus,
          answeredAt: now,
        }) as AnyTransaction,
        db.tx.callParticipants[participantId]
          .update({
            status: "joined" as CallParticipantStatus,
            joinedAt: now,
            isMuted: false,
            isVideoOn: false,
          })
          .link({
            call: callId,
            user: user.id,
          }) as AnyTransaction,
      ];

      await db.transact(txns);
    },
    [user],
  );

  const endCall = useCallback(async (callId: string) => {
    const now = Date.now();
    try {
      const { data: callData } = await db.queryOnce({
        calls: { $: { where: { id: callId } } },
      });
      const call = callData?.calls?.[0] as Record<string, unknown> | undefined;
      const answeredAt = call?.answeredAt as number | undefined;
      const duration = answeredAt ? Math.floor((now - answeredAt) / 1000) : 0;

      await db.transact(
        db.tx.calls[callId].update({
          status: "ended" as CallStatus,
          endedAt: now,
          duration,
        }),
      );
    } catch (err) {
      console.error("End call error:", err);
    }
  }, []);

  const declineCall = useCallback(
    async (callId: string) => {
      if (!user) return;
      await db.transact(
        db.tx.calls[callId].update({
          status: "declined" as CallStatus,
          endedAt: Date.now(),
        }),
      );
    },
    [user],
  );

  return {
    callHistory,
    isLoading,
    initiateCall,
    answerCall,
    endCall,
    declineCall,
  };
}
