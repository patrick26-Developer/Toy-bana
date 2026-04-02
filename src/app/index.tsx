// src/app/index.tsx
// ══════════════════════════════════════════════════════════════
// ROUTE RACINE - Redirection automatique
// ══════════════════════════════════════════════════════════════
//
// Cette route ne devrait jamais être vue par l'utilisateur.
// Le AuthGate dans _layout.tsx redirige automatiquement :
// - Connecté → /(tabs)
// - Non connecté → /(auth)/welcome
//
// Ce fichier existe uniquement comme fallback au cas où
// l'AuthGate n'a pas encore eu le temps de rediriger.
//
// NOTE : On utilise "as any" sur les href car expo-router
// avec typedRoutes peut ne pas reconnaître les chemins de
// groupes de routes. C'est un comportement connu et sans danger.
// Les types sont regénérés à chaque build dans .expo/types/.
// ══════════════════════════════════════════════════════════════

import { db } from "@/lib/db";
import { Redirect } from "expo-router";

export default function IndexRedirect() {
  const { user, isLoading } = db.useAuth();

  // Pendant le chargement, ne rien afficher
  // L'AuthGate gère l'affichage du spinner
  if (isLoading) return null;

  // Rediriger selon l'état d'authentification
  if (user) {
    return <Redirect href={"/(tabs)" as any} />;
  }

  return <Redirect href={"/(auth)/welcome" as any} />;
}
