// instant.schema.ts
import { i } from "@instantdb/react-native";

const _schema = i.schema({
  entities: {
    $users: i.entity({
      email: i.string().unique().indexed(),
      username: i.string().optional(),
      displayName: i.string().optional(),
      avatarUrl: i.string().optional(),
      bio: i.string().optional(),
      status: i.string().optional(),
      lastSeen: i.number().optional(),
      isOnline: i.boolean().optional(),
      phoneNumber: i.string().optional(),
      about: i.string().optional(),
      pushToken: i.string().optional(),
      privacyLastSeen: i.string().optional(),
      privacyProfilePhoto: i.string().optional(),
      privacyAbout: i.string().optional(),
    }),

    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),

    contacts: i.entity({
      status: i.string().indexed(),
      createdAt: i.number().indexed(),
      acceptedAt: i.number().optional(),
      blockedAt: i.number().optional(),
      initiatedBy: i.string(),
      addedVia: i.string().optional(),
    }),

    sharedFiles: i.entity({
      type: i.string().indexed(),
      fileName: i.string(),
      fileSize: i.number(),
      mimeType: i.string(),
      width: i.number().optional(),
      height: i.number().optional(),
      duration: i.number().optional(),
      thumbnailUrl: i.string().optional(),
      downloadUrl: i.string(),
      createdAt: i.number().indexed(),
    }),

    conversations: i.entity({
      name: i.string().optional(),
      description: i.string().optional(),
      avatarUrl: i.string().optional(),
      isGroup: i.boolean(),
      createdAt: i.number().indexed(),
      updatedAt: i.number().indexed(),
      lastMessageContent: i.string().optional(),
      lastMessageAuthor: i.string().optional(),
      lastMessageAt: i.number().optional().indexed(),
      lastMessageType: i.string().optional(),
      groupSettings: i.json().optional(),
    }),

    messages: i.entity({
      content: i.string(),
      type: i.string().indexed(),
      createdAt: i.number().indexed(),
      editedAt: i.number().optional(),
      isDeleted: i.boolean().optional(),
      deletedForEveryone: i.boolean().optional(),
      metadata: i.json().optional(),
      forwardedFrom: i.string().optional(),
      duration: i.number().optional(),
      mimeType: i.string().optional(),
      fileName: i.string().optional(),
      fileSize: i.number().optional(),
      thumbnailUrl: i.string().optional(),
      waveform: i.json().optional(),
    }),

    members: i.entity({
      role: i.string(),
      joinedAt: i.number().indexed(),
      lastReadAt: i.number().optional(),
      lastReadMessageId: i.string().optional(),
      unreadCount: i.number().optional(),
      nickname: i.string().optional(),
      isMuted: i.boolean().optional(),
      isPinned: i.boolean().optional(),
      isArchived: i.boolean().optional(),
      mutedUntil: i.number().optional(),
    }),

    reactions: i.entity({
      emoji: i.string(),
      createdAt: i.number(),
    }),

    starredMessages: i.entity({
      createdAt: i.number(),
    }),

    roles: i.entity({
      type: i.string().indexed(),
      description: i.string().optional(),
    }),

    messageReceipts: i.entity({
      status: i.string(),
      deliveredAt: i.number().optional(),
      readAt: i.number().optional(),
    }),

    calls: i.entity({
      type: i.string(),
      status: i.string(),
      startedAt: i.number().indexed(),
      answeredAt: i.number().optional(),
      endedAt: i.number().optional(),
      duration: i.number().optional(),
      isGroupCall: i.boolean().optional(),
    }),

    callParticipants: i.entity({
      joinedAt: i.number().optional(),
      leftAt: i.number().optional(),
      status: i.string(),
      isMuted: i.boolean().optional(),
      isVideoOn: i.boolean().optional(),
    }),

    statuses: i.entity({
      type: i.string(),
      content: i.string().optional(),
      mediaUrl: i.string().optional(),
      backgroundColor: i.string().optional(),
      caption: i.string().optional(),
      createdAt: i.number().indexed(),
      expiresAt: i.number().indexed(),
      viewCount: i.number().optional(),
    }),

    statusViews: i.entity({
      viewedAt: i.number(),
    }),
  },

  links: {
    messageConversation: {
      forward: {
        on: "messages",
        has: "one",
        label: "conversation",
        onDelete: "cascade",
      },
      reverse: { on: "conversations", has: "many", label: "messages" },
    },
    messageAuthor: {
      forward: { on: "messages", has: "one", label: "author" },
      reverse: { on: "$users", has: "many", label: "sentMessages" },
    },
    messageReplyTo: {
      forward: { on: "messages", has: "one", label: "replyTo" },
      reverse: { on: "messages", has: "many", label: "replies" },
    },
    messageFiles: {
      forward: { on: "messages", has: "many", label: "attachments" },
      reverse: { on: "$files", has: "many", label: "messages" },
    },

    memberConversation: {
      forward: {
        on: "members",
        has: "one",
        label: "conversation",
        onDelete: "cascade",
      },
      reverse: { on: "conversations", has: "many", label: "members" },
    },
    memberUser: {
      forward: { on: "members", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "memberships" },
    },

    reactionMessage: {
      forward: {
        on: "reactions",
        has: "one",
        label: "message",
        onDelete: "cascade",
      },
      reverse: { on: "messages", has: "many", label: "reactions" },
    },
    reactionUser: {
      forward: { on: "reactions", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "reactions" },
    },

    starredMessageMessage: {
      forward: {
        on: "starredMessages",
        has: "one",
        label: "message",
        onDelete: "cascade",
      },
      reverse: { on: "messages", has: "many", label: "stars" },
    },
    starredMessageUser: {
      forward: { on: "starredMessages", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "starredMessages" },
    },

    conversationCreator: {
      forward: { on: "conversations", has: "one", label: "creator" },
      reverse: { on: "$users", has: "many", label: "createdConversations" },
    },

    userAvatar: {
      forward: { on: "$users", has: "one", label: "avatarFile" },
      reverse: { on: "$files", has: "one", label: "avatarOf" },
    },
    userRoles: {
      forward: { on: "$users", has: "many", label: "roles" },
      reverse: { on: "roles", has: "many", label: "users" },
    },

    receiptMessage: {
      forward: {
        on: "messageReceipts",
        has: "one",
        label: "message",
        onDelete: "cascade",
      },
      reverse: { on: "messages", has: "many", label: "receipts" },
    },
    receiptUser: {
      forward: { on: "messageReceipts", has: "one", label: "recipient" },
      reverse: { on: "$users", has: "many", label: "messageReceipts" },
    },

    contactOwner: {
      forward: { on: "contacts", has: "one", label: "owner" },
      reverse: { on: "$users", has: "many", label: "myContacts" },
    },
    contactTarget: {
      forward: { on: "contacts", has: "one", label: "contact" },
      reverse: { on: "$users", has: "many", label: "addedByContacts" },
    },

    sharedFileStorage: {
      forward: { on: "sharedFiles", has: "one", label: "file" },
      reverse: { on: "$files", has: "many", label: "sharedFileInfo" },
    },
    sharedFileConversation: {
      forward: {
        on: "sharedFiles",
        has: "one",
        label: "conversation",
        onDelete: "cascade",
      },
      reverse: { on: "conversations", has: "many", label: "sharedFiles" },
    },
    sharedFileSender: {
      forward: { on: "sharedFiles", has: "one", label: "sender" },
      reverse: { on: "$users", has: "many", label: "sharedFiles" },
    },
    sharedFileMessage: {
      forward: {
        on: "sharedFiles",
        has: "one",
        label: "message",
        onDelete: "cascade",
      },
      reverse: { on: "messages", has: "many", label: "sharedFileInfo" },
    },

    callConversation: {
      forward: { on: "calls", has: "one", label: "conversation" },
      reverse: { on: "conversations", has: "many", label: "calls" },
    },
    callCaller: {
      forward: { on: "calls", has: "one", label: "caller" },
      reverse: { on: "$users", has: "many", label: "initiatedCalls" },
    },
    participantCall: {
      forward: {
        on: "callParticipants",
        has: "one",
        label: "call",
        onDelete: "cascade",
      },
      reverse: { on: "calls", has: "many", label: "participants" },
    },
    participantUser: {
      forward: { on: "callParticipants", has: "one", label: "user" },
      reverse: { on: "$users", has: "many", label: "callParticipations" },
    },

    statusAuthor: {
      forward: { on: "statuses", has: "one", label: "author" },
      reverse: { on: "$users", has: "many", label: "statuses" },
    },
    viewStatus: {
      forward: {
        on: "statusViews",
        has: "one",
        label: "status",
        onDelete: "cascade",
      },
      reverse: { on: "statuses", has: "many", label: "views" },
    },
    viewUser: {
      forward: { on: "statusViews", has: "one", label: "viewer" },
      reverse: { on: "$users", has: "many", label: "statusViews" },
    },
  },

  rooms: {
    chat: {
      presence: i.entity({
        name: i.string(),
        avatarUrl: i.string(),
        isTyping: i.boolean(),
        status: i.string(),
        lastActive: i.number(),
      }),
      topics: {
        liveReaction: i.entity({
          emoji: i.string(),
          messageId: i.string(),
          x: i.number(),
          y: i.number(),
        }),
        newMessage: i.entity({
          messageId: i.string(),
          preview: i.string(),
        }),
      },
    },
    global: {
      presence: i.entity({
        userId: i.string(),
        name: i.string(),
        avatarUrl: i.string(),
        status: i.string(),
      }),
    },
    call: {
      presence: i.entity({
        name: i.string(),
        avatarUrl: i.string(),
        isMuted: i.boolean(),
        isVideoOn: i.boolean(),
        isSpeaking: i.boolean(),
      }),
      topics: {
        signal: i.entity({
          type: i.string(),
          payload: i.json(),
          from: i.string(),
          to: i.string(),
        }),
        callEvent: i.entity({
          type: i.string(),
          userId: i.string(),
        }),
      },
    },
  },
});

type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
