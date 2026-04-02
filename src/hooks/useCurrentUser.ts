// src/hooks/useCurrentUser.ts
import { db } from "@/lib/db";
import type { User } from "@/types";
import { useEffect } from "react";

const LAST_SEEN_INTERVAL = 30_000;

interface AuthUser {
  id: string;
  email: string;
}

interface UseCurrentUserReturn {
  user: AuthUser | null;
  profile: User | null;
  isLoading: boolean;
  isGuest: boolean;
  error: unknown;
}

export function useCurrentUser(): UseCurrentUserReturn {
  const { isLoading: isAuthLoading, user, error: authError } = db.useAuth();

  const {
    isLoading: isProfileLoading,
    data,
    error: profileError,
  } = db.useQuery(user ? { $users: { $: { where: { id: user.id } } } } : null);

  // Mise à jour lastSeen + isOnline
  useEffect(() => {
    if (!user) return;

    const update = () => {
      db.transact(
        db.tx.$users[user.id].update({
          lastSeen: Date.now(),
          isOnline: true,
        }),
      ).catch(() => {});
    };

    update();
    const interval = setInterval(update, LAST_SEEN_INTERVAL);

    return () => {
      clearInterval(interval);
      db.transact(
        db.tx.$users[user.id].update({
          isOnline: false,
          lastSeen: Date.now(),
        }),
      ).catch(() => {});
    };
  }, [user?.id]);

  const profile = (data?.$users?.[0] as User | undefined) ?? null;

  // Détection mode invité : connecté mais pas d'email
  const isGuest = !!user && !user.email;

  return {
    user: user ? { id: user.id, email: user.email ?? "" } : null,
    profile,
    isLoading: isAuthLoading || isProfileLoading,
    isGuest,
    error: authError || profileError,
  };
}
