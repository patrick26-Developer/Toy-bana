// instant.perms.ts
import type { InstantRules } from "@instantdb/react-native";

const rules = {
  attrs: {
    allow: {
      $default: "true",
    },
  },

  $users: {
    allow: {
      view: "true",
      update: "auth.id == data.id",
      delete: "false",
    },
  },

  $files: {
    bind: {
      isOwner: "data.path.startsWith(auth.id + '/')",
    },
    allow: {
      view: "auth.id != null",
      create: "isOwner",
      update: "isOwner",
      delete: "isOwner",
    },
  },

  conversations: {
    bind: {
      isMember: "auth.id in data.ref('members.user.id')",
      isCreator: "auth.id in data.ref('creator.id')",
    },
    allow: {
      view: "isMember",
      create: "auth.id != null",
      update: "isMember",
      delete: "isCreator",
    },
  },

  messages: {
    bind: {
      isAuthor: "auth.id in data.ref('author.id')",
      isMember: "auth.id in data.ref('conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isAuthor",
      delete: "isAuthor",
    },
  },

  members: {
    bind: {
      isSelf: "auth.id in data.ref('user.id')",
      isMember: "auth.id in data.ref('conversation.members.user.id')",
      isAdmin:
        "auth.id in data.ref('conversation.members.user.id') && 'admin' in data.ref('conversation.members.role')",
    },
    allow: {
      view: "isMember",
      create: "auth.id != null",
      update: "isSelf",
      delete: "isSelf || isAdmin",
    },
  },

  reactions: {
    bind: {
      isOwner: "auth.id in data.ref('user.id')",
      isMember: "auth.id in data.ref('message.conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isOwner",
      delete: "isOwner",
    },
  },

  starredMessages: {
    bind: {
      isOwner: "auth.id in data.ref('user.id')",
    },
    allow: {
      view: "isOwner",
      create: "auth.id != null",
      update: "false",
      delete: "isOwner",
    },
  },

  roles: {
    allow: {
      view: "auth.id != null",
      create: "false",
      update: "false",
      delete: "false",
    },
  },

  messageReceipts: {
    bind: {
      isRecipient: "auth.id in data.ref('recipient.id')",
      isMember: "auth.id in data.ref('message.conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isRecipient",
      delete: "false",
    },
  },

  contacts: {
    bind: {
      isOwner: "auth.id in data.ref('owner.id')",
      isTarget: "auth.id in data.ref('contact.id')",
    },
    allow: {
      view: "isOwner || isTarget",
      create: "auth.id != null",
      update: "isOwner || isTarget",
      delete: "isOwner || isTarget",
    },
  },

  sharedFiles: {
    bind: {
      isSender: "auth.id in data.ref('sender.id')",
      isMember: "auth.id in data.ref('conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isSender",
      delete: "isSender",
    },
  },

  calls: {
    bind: {
      isCaller: "auth.id in data.ref('caller.id')",
      isParticipant: "auth.id in data.ref('participants.user.id')",
      isMember: "auth.id in data.ref('conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isCaller || isParticipant",
      delete: "isCaller",
    },
  },

  callParticipants: {
    bind: {
      isSelf: "auth.id in data.ref('user.id')",
      isCaller: "auth.id in data.ref('call.caller.id')",
      isMember: "auth.id in data.ref('call.conversation.members.user.id')",
    },
    allow: {
      view: "isMember",
      create: "isMember",
      update: "isSelf",
      delete: "isSelf || isCaller",
    },
  },

  statuses: {
    bind: {
      isAuthor: "auth.id in data.ref('author.id')",
      isContact: "auth.id in data.ref('author.addedByContacts.owner.id')",
    },
    allow: {
      view: "isAuthor || isContact",
      create: "auth.id != null",
      update: "isAuthor",
      delete: "isAuthor",
    },
  },

  statusViews: {
    bind: {
      isViewer: "auth.id in data.ref('viewer.id')",
      isAuthor: "auth.id in data.ref('status.author.id')",
      canView: "auth.id in data.ref('status.author.addedByContacts.owner.id')",
    },
    allow: {
      view: "isViewer || isAuthor",
      create: "canView",
      update: "false",
      delete: "false",
    },
  },
} satisfies InstantRules;

export default rules;
