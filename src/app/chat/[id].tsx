// src/app/chat/[id].tsx
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, MoreVertical, Phone, Video, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  DocumentMessage,
  ImageMessage,
  MessageBubble,
  MessageInput,
  TypingIndicator,
} from "@/components/chat";
import { Avatar } from "@/components/ui";
import { useTheme } from "@/contexts/ThemeContext";
import {
  useChatFiles,
  useChatPresence,
  useLastSeen,
  useMessageReceipts,
  useMessages,
  useTypingIndicator,
} from "@/hooks";
import { db } from "@/lib/db";
import type {
  MessageWithDetails,
  ReceiptStatus,
  ReplyToData,
  User
} from "@/types";

function parseImageMetadata(
  metadata: unknown,
): { width?: number; height?: number } | null {
  if (!metadata) return null;
  if (typeof metadata === "string") {
    try {
      return JSON.parse(metadata);
    } catch {
      return null;
    }
  }
  if (typeof metadata === "object") return metadata as any;
  return null;
}

export default function ChatScreen() {
  const { colors, isDark } = useTheme();
  const { id: conversationId } = useLocalSearchParams<{ id: string }>();

  const {
    messages,
    sendMessage,
    editMessage,
    deleteMessage,
    currentUserId,
    getGroupedReactions,
    getReplyData,
  } = useMessages(conversationId);

  const { typingText, startTyping, stopTyping } =
    useTypingIndicator(conversationId);
  const { onlineMembers, onlineCount } = useChatPresence(conversationId);
  const { getMessageStatus, markAsRead } = useMessageReceipts(conversationId);
  const { sendImage, sendDocument, isUploading, uploadProgress } =
    useChatFiles(conversationId);

  const flatListRef = useRef<FlatList>(null);
  const [messageText, setMessageText] = useState("");
  const [replyingTo, setReplyingTo] = useState<ReplyToData | null>(null);

  const { data: convoData } = db.useQuery(
    conversationId
      ? {
          conversations: {
            $: { where: { id: conversationId } },
            members: { user: {} },
            creator: {},
          },
        }
      : null,
  );

  const conversation = convoData?.conversations?.[0];

  const conversationName = useMemo((): string => {
    if (!conversation) return "Conversation";
    if (conversation.isGroup) return conversation.name || "Groupe";
    const other = conversation.members?.find(
      (m) => m.user?.id !== currentUserId,
    );
    const u = other?.user as User | undefined;
    return u?.displayName || u?.email?.split("@")[0] || "Conversation";
  }, [conversation, currentUserId]);

  const conversationAvatar = useMemo((): string | null => {
    if (!conversation) return null;
    if (conversation.isGroup) return conversation.avatarUrl ?? null;
    const other = conversation.members?.find(
      (m) => m.user?.id !== currentUserId,
    );
    return (other?.user as User | undefined)?.avatarUrl ?? null;
  }, [conversation, currentUserId]);

  const otherUserId = useMemo((): string | undefined => {
    if (!conversation || conversation.isGroup) return undefined;
    const other = conversation.members?.find(
      (m) => m.user?.id !== currentUserId,
    );
    return (other?.user as User | undefined)?.id;
  }, [conversation, currentUserId]);

  const { lastSeenText, isOnline } = useLastSeen(otherUserId);
  const isGroup = conversation?.isGroup ?? false;

  const headerStatus = useMemo((): string => {
    if (isGroup) return `${onlineCount} en ligne`;
    if (isOnline) return "en ligne";
    return lastSeenText || "";
  }, [isGroup, onlineCount, isOnline, lastSeenText]);

  useEffect(() => {
    if (!messages.length || !currentUserId || !conversation) return;
    const unreadIds = messages
      .filter((m) => m.author?.id !== currentUserId)
      .map((m) => m.id);
    if (unreadIds.length > 0) markAsRead(unreadIds).catch(() => {});
    const member = conversation.members?.find(
      (m) => m.user?.id === currentUserId,
    );
    if (member)
      db.transact(
        db.tx.members[member.id].update({
          lastReadAt: Date.now(),
          unreadCount: 0,
        }),
      ).catch(() => {});
  }, [messages.length, conversationId, currentUserId, conversation]);

  const handleGoBack = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)" as any);
  };

  const handleVoiceCall = (): void => {
    Alert.alert("Appel vocal", `Appeler ${conversationName} ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Appeler",
        onPress: () => Alert.alert("Bientôt", "Les appels arrivent bientôt."),
      },
    ]);
  };

  const handleVideoCall = (): void => {
    Alert.alert("Appel vidéo", `Appel vidéo avec ${conversationName} ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Appeler",
        onPress: () => Alert.alert("Bientôt", "Les appels arrivent bientôt."),
      },
    ]);
  };

  const handleMoreOptions = (): void => {
    Alert.alert(conversationName, undefined, [
      { text: "Voir le profil" },
      { text: "Médias partagés" },
      { text: "Rechercher" },
      { text: "Notifications" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: () =>
          Alert.alert("Supprimer ?", "Irréversible.", [
            { text: "Annuler", style: "cancel" },
            {
              text: "Supprimer",
              style: "destructive",
              onPress: handleGoBack,
            },
          ]),
      },
      { text: "Annuler", style: "cancel" },
    ]);
  };

  const getAuthorName = (msg: MessageWithDetails): string => {
    const a = msg.author as User | undefined;
    return a?.displayName || a?.email?.split("@")[0] || "Utilisateur";
  };

  const handleMessageLongPress = (msg: MessageWithDetails): void => {
    const isMine = (msg.author as User | undefined)?.id === currentUserId;
    const authorName = getAuthorName(msg);
    const authorId = (msg.author as User | undefined)?.id || "";

    const options: any[] = [
      {
        text: "Répondre",
        onPress: () =>
          setReplyingTo({
            id: msg.id,
            content: msg.content,
            type: msg.type,
            authorName,
            authorId,
          }),
      },
      { text: "Copier" },
    ];
    if (isMine) {
      options.push({
        text: "Modifier",
        onPress: () => setMessageText(msg.content),
      });
      options.push({
        text: "Supprimer pour moi",
        style: "destructive",
        onPress: () => deleteMessage(msg.id, false),
      });
      options.push({
        text: "Supprimer pour tous",
        style: "destructive",
        onPress: () =>
          Alert.alert("Supprimer pour tous ?", undefined, [
            { text: "Annuler", style: "cancel" },
            {
              text: "Supprimer",
              style: "destructive",
              onPress: () => deleteMessage(msg.id, true),
            },
          ]),
      });
    }
    options.push({ text: "Annuler", style: "cancel" });
    Alert.alert(
      isMine ? "Votre message" : `Message de ${authorName}`,
      msg.content.substring(0, 80) + (msg.content.length > 80 ? "..." : ""),
      options,
    );
  };

  const handleSend = useCallback(async (): Promise<void> => {
    if (!messageText.trim()) return;
    const text = messageText;
    const replyId = replyingTo?.id;
    setMessageText("");
    setReplyingTo(null);
    stopTyping();
    await sendMessage(text, "text", replyId);
  }, [messageText, sendMessage, replyingTo, stopTyping]);

  const invertedMessages = useMemo(() => [...messages].reverse(), [messages]);

  const renderMessage = useCallback(
    ({ item }: { item: MessageWithDetails }) => {
      const author = item.author as User | undefined;
      const isMine = author?.id === currentUserId;
      const authorName =
        author?.displayName || author?.email?.split("@")[0] || "Utilisateur";
      const authorId = author?.id || "";
      const receiptStatus: ReceiptStatus | undefined = isMine
        ? getMessageStatus(item.id, authorId)
        : undefined;

      if (item.type === "image") {
        const meta = parseImageMetadata(item.metadata);
        return (
          <ImageMessage
            imageUrl={item.content}
            isMine={isMine}
            createdAt={item.createdAt}
            width={meta?.width}
            height={meta?.height}
            receiptStatus={receiptStatus}
          />
        );
      }
      if (item.type === "document") {
        return (
          <DocumentMessage
            fileName={item.fileName || "Document"}
            fileSize={item.fileSize || 0}
            mimeType={item.mimeType || "application/octet-stream"}
            downloadUrl={item.content}
            isMine={isMine}
            createdAt={item.createdAt}
            receiptStatus={receiptStatus}
          />
        );
      }

      const replyToData: ReplyToData | null = getReplyData(item);

      return (
        <MessageBubble
          content={item.content}
          isMine={isMine}
          authorName={authorName}
          authorAvatar={author?.avatarUrl}
          createdAt={item.createdAt}
          isEdited={!!item.editedAt}
          isDeleted={item.isDeleted ?? false}
          showAuthor={isGroup && !isMine}
          reactions={getGroupedReactions(item)}
          receiptStatus={receiptStatus}
          replyTo={replyToData}
          onLongPress={() => handleMessageLongPress(item)}
          onReply={() =>
            setReplyingTo({
              id: item.id,
              content: item.content,
              type: item.type,
              authorName,
              authorId,
            })
          }
        />
      );
    },
    [
      currentUserId,
      isGroup,
      getMessageStatus,
      getGroupedReactions,
      getReplyData,
    ],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.chatBackground }}>
      {/* HEADER */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 8,
          paddingBottom: 10,
          paddingTop: 56,
          backgroundColor: isDark
            ? "rgba(10,10,10,0.95)"
            : "rgba(255,255,255,0.95)",
          borderBottomWidth: 0.5,
          borderBottomColor: colors.separator,
        }}
      >
        <TouchableOpacity
          onPress={handleGoBack}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{ padding: 8, borderRadius: 20 }}
        >
          <ArrowLeft size={24} color={colors.textPrimary} strokeWidth={2} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          style={{
            flexDirection: "row",
            alignItems: "center",
            flex: 1,
            gap: 10,
          }}
        >
          <Avatar
            name={conversationName}
            imageUrl={conversationAvatar}
            size="sm"
            showStatus={!isGroup}
            isOnline={isOnline}
          />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: colors.textPrimary,
                letterSpacing: -0.2,
              }}
              numberOfLines={1}
            >
              {conversationName}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "500",
                color: isOnline ? colors.online : colors.textTertiary,
                marginTop: 1,
              }}
            >
              {headerStatus}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity
            onPress={handleVideoCall}
            activeOpacity={0.7}
            style={{ padding: 8, borderRadius: 20 }}
          >
            <Video size={21} color={colors.textPrimary} strokeWidth={1.8} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleVoiceCall}
            activeOpacity={0.7}
            style={{ padding: 8, borderRadius: 20 }}
          >
            <Phone size={19} color={colors.textPrimary} strokeWidth={1.8} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleMoreOptions}
            activeOpacity={0.7}
            style={{ padding: 8, borderRadius: 20 }}
          >
            <MoreVertical
              size={19}
              color={colors.textPrimary}
              strokeWidth={1.8}
            />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={invertedMessages}
          inverted
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingVertical: 8 }}
          removeClippedSubviews
          maxToRenderPerBatch={15}
          windowSize={10}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
        />

        <TypingIndicator typingText={typingText} />

        {replyingTo && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 16,
              paddingVertical: 10,
              backgroundColor: isDark
                ? "rgba(17,17,17,0.95)"
                : "rgba(255,255,255,0.95)",
              borderTopWidth: 0.5,
              borderTopColor: colors.separator,
            }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: colors.surfaceHover,
                borderLeftWidth: 3,
                borderLeftColor: colors.primary,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: colors.primary,
                }}
                numberOfLines={1}
              >
                {replyingTo.authorName}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: colors.textSecondary,
                  marginTop: 2,
                }}
                numberOfLines={1}
              >
                {replyingTo.content}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setReplyingTo(null)}
              activeOpacity={0.7}
              style={{ marginLeft: 8, padding: 8 }}
            >
              <X size={20} color={colors.textTertiary} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        )}

        <MessageInput
          value={messageText}
          onChangeText={setMessageText}
          onSend={handleSend}
          onKeyPress={startTyping}
          onAttachImage={(s) => sendImage(s)}
          onAttachDocument={() => sendDocument()}
          isUploading={isUploading}
          uploadProgress={uploadProgress}
          replyTo={replyingTo}
          onCancelReply={() => setReplyingTo(null)}
        />
      </KeyboardAvoidingView>
    </View>
  );
}
