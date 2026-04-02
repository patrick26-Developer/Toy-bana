// src/hooks/useContacts.ts
import { db } from "@/lib/db";
import type {
  ContactAddedVia,
  ContactEntry,
  ContactStatus,
  User,
  UserSearchResult
} from "@/types";
import { id } from "@instantdb/react-native";
import { useCallback, useMemo, useState } from "react";

interface UseContactsReturn {
  contacts: ContactEntry[];
  allContacts: ContactEntry[];
  pendingReceived: ContactEntry[];
  pendingSent: ContactEntry[];
  blockedContacts: ContactEntry[];
  isLoading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchUser: (query: string) => Promise<void>;
  searchResults: UserSearchResult[];
  isSearching: boolean;
  addContact: (
    targetUserId: string,
    via?: ContactAddedVia,
  ) => Promise<string | null>;
  acceptContact: (contactEntryId: string) => Promise<void>;
  rejectContact: (contactEntryId: string) => Promise<void>;
  blockContact: (contactEntryId: string) => Promise<void>;
  unblockContact: (contactEntryId: string) => Promise<void>;
  removeContact: (contactEntryId: string) => Promise<void>;
  getContactUserIds: () => string[];
  getPendingSentUserIds: () => string[];
  getPendingReceivedUserIds: () => string[];
}

// Helper to extract contact entry from raw data
function mapContact(
  c: Record<string, unknown>,
  userField: "contact" | "owner",
): ContactEntry {
  const u = c[userField] as Record<string, unknown> | null | undefined;
  return {
    contactEntryId: c.id as string,
    user: u
      ? {
          id: u.id as string,
          email: u.email as string,
          displayName: u.displayName as string | null | undefined,
          avatarUrl: u.avatarUrl as string | null | undefined,
          bio: u.bio as string | null | undefined,
          phoneNumber: u.phoneNumber as string | null | undefined,
          isOnline: u.isOnline as boolean | null | undefined,
          lastSeen: u.lastSeen as number | null | undefined,
        }
      : null,
    addedVia: c.addedVia as string | null | undefined,
    acceptedAt: c.acceptedAt as number | null | undefined,
    createdAt: c.createdAt as number | null | undefined,
    blockedAt: c.blockedAt as number | null | undefined,
  };
}

export function useContacts(): UseContactsReturn {
  const { user } = db.useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const { data: myContactsData, isLoading: l1 } = db.useQuery(
    user
      ? {
          contacts: {
            $: { where: { "owner.id": user.id } },
            owner: {},
            contact: {},
          },
        }
      : null,
  );

  const { data: addedByData, isLoading: l2 } = db.useQuery(
    user
      ? {
          contacts: {
            $: { where: { "contact.id": user.id } },
            owner: {},
            contact: {},
          },
        }
      : null,
  );

  const myRaw = (myContactsData?.contacts ?? []) as Record<string, unknown>[];
  const addedRaw = (addedByData?.contacts ?? []) as Record<string, unknown>[];

  const contacts = useMemo((): ContactEntry[] => {
    if (!user) return [];
    const myAccepted = myRaw
      .filter((c) => c.status === "accepted")
      .map((c) => mapContact(c, "contact"));
    const addedAccepted = addedRaw
      .filter((c) => c.status === "accepted")
      .map((c) => mapContact(c, "owner"));

    const seen = new Set<string>();
    return [...myAccepted, ...addedAccepted]
      .filter((c) => {
        if (!c.user?.id || seen.has(c.user.id)) return false;
        seen.add(c.user.id);
        return true;
      })
      .sort((a, b) => {
        const na = (a.user?.displayName || a.user?.email || "").toLowerCase();
        const nb = (b.user?.displayName || b.user?.email || "").toLowerCase();
        return na.localeCompare(nb);
      });
  }, [user, myRaw, addedRaw]);

  const pendingReceived = useMemo(
    () =>
      addedRaw
        .filter((c) => c.status === "pending")
        .map((c) => mapContact(c, "owner")),
    [addedRaw],
  );

  const pendingSent = useMemo(
    () =>
      myRaw
        .filter((c) => c.status === "pending")
        .map((c) => mapContact(c, "contact")),
    [myRaw],
  );

  const blockedContacts = useMemo(
    () =>
      myRaw
        .filter((c) => c.status === "blocked")
        .map((c) => mapContact(c, "contact")),
    [myRaw],
  );

  const filteredContacts = useMemo((): ContactEntry[] => {
    if (!searchQuery.trim()) return contacts;
    const q = searchQuery.toLowerCase().trim();
    return contacts.filter((c) => {
      const name = (c.user?.displayName || c.user?.email || "").toLowerCase();
      const email = (c.user?.email || "").toLowerCase();
      const phone = (c.user?.phoneNumber || "").toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q);
    });
  }, [contacts, searchQuery]);

  const getContactUserIds = useCallback(
    () => contacts.map((c) => c.user?.id).filter((uid): uid is string => !!uid),
    [contacts],
  );

  const getPendingSentUserIds = useCallback(
    () =>
      pendingSent.map((c) => c.user?.id).filter((uid): uid is string => !!uid),
    [pendingSent],
  );

  const getPendingReceivedUserIds = useCallback(
    () =>
      pendingReceived
        .map((c) => c.user?.id)
        .filter((uid): uid is string => !!uid),
    [pendingReceived],
  );

  const searchUser = useCallback(
    async (query: string) => {
      if (!user || !query.trim()) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      try {
        const trimmed = query.trim().toLowerCase();
        const normalized = trimmed.replace(/[\s\-()]/g, "");

        const [emailRes, phoneRes, usernameRes] = await Promise.all([
          db.queryOnce({
            $users: { $: { where: { email: trimmed } } },
          }),
          db.queryOnce({
            $users: { $: { where: { phoneNumber: normalized } } },
          }),
          db.queryOnce({
            $users: { $: { where: { username: trimmed } } },
          }),
        ]);

        const allFound: User[] = [
          ...((emailRes.data?.$users ?? []) as User[]),
          ...((phoneRes.data?.$users ?? []) as User[]),
          ...((usernameRes.data?.$users ?? []) as User[]),
        ];

        const seen = new Set<string>();
        const contactIds = new Set(getContactUserIds());
        const sentIds = new Set(getPendingSentUserIds());
        const receivedIds = new Set(getPendingReceivedUserIds());

        const results: UserSearchResult[] = allFound
          .filter((u) => {
            if (u.id === user.id || seen.has(u.id)) return false;
            seen.add(u.id);
            return true;
          })
          .map((u) => ({
            id: u.id,
            email: u.email,
            displayName: u.displayName,
            avatarUrl: u.avatarUrl,
            bio: u.bio,
            phoneNumber: u.phoneNumber,
            isOnline: u.isOnline,
            isAlreadyContact: contactIds.has(u.id),
            isPendingSent: sentIds.has(u.id),
            isPendingReceived: receivedIds.has(u.id),
          }));

        setSearchResults(results);
      } catch (err) {
        console.error("Search error:", err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [user, getContactUserIds, getPendingSentUserIds, getPendingReceivedUserIds],
  );

  const addContact = useCallback(
    async (
      targetUserId: string,
      via: ContactAddedVia = "email",
    ): Promise<string | null> => {
      if (!user || targetUserId === user.id) return null;

      const existingIds = new Set([
        ...getContactUserIds(),
        ...getPendingSentUserIds(),
        ...getPendingReceivedUserIds(),
      ]);
      if (existingIds.has(targetUserId)) return null;

      const contactId = id();
      await db.transact(
        db.tx.contacts[contactId]
          .update({
            status: "pending" as ContactStatus,
            createdAt: Date.now(),
            initiatedBy: user.id,
            addedVia: via,
          })
          .link({ owner: user.id, contact: targetUserId }),
      );
      return contactId;
    },
    [user, getContactUserIds, getPendingSentUserIds, getPendingReceivedUserIds],
  );

  const acceptContact = useCallback(async (contactEntryId: string) => {
    await db.transact(
      db.tx.contacts[contactEntryId].update({
        status: "accepted" as ContactStatus,
        acceptedAt: Date.now(),
      }),
    );
  }, []);

  const rejectContact = useCallback(async (contactEntryId: string) => {
    await db.transact(db.tx.contacts[contactEntryId].delete());
  }, []);

  const blockContact = useCallback(async (contactEntryId: string) => {
    await db.transact(
      db.tx.contacts[contactEntryId].update({
        status: "blocked" as ContactStatus,
        blockedAt: Date.now(),
      }),
    );
  }, []);

  const unblockContact = useCallback(async (contactEntryId: string) => {
    await db.transact(
      db.tx.contacts[contactEntryId].update({
        status: "accepted" as ContactStatus,
        blockedAt: null,
      }),
    );
  }, []);

  const removeContact = useCallback(async (contactEntryId: string) => {
    await db.transact(db.tx.contacts[contactEntryId].delete());
  }, []);

  return {
    contacts: filteredContacts,
    allContacts: contacts,
    pendingReceived,
    pendingSent,
    blockedContacts,
    isLoading: l1 || l2,
    searchQuery,
    setSearchQuery,
    searchUser,
    searchResults,
    isSearching,
    addContact,
    acceptContact,
    rejectContact,
    blockContact,
    unblockContact,
    removeContact,
    getContactUserIds,
    getPendingSentUserIds,
    getPendingReceivedUserIds,
  };
}
