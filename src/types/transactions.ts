// src/types/transactions.ts
import type { TransactionChunk } from "@instantdb/react-native";
import type { AppSchema } from "../../instant.schema";

/**
 * Type générique pour n'importe quelle transaction InstantDB sur notre schéma.
 * Utilisé quand on mélange des transactions sur différentes entités
 * dans un seul appel à db.transact([...]).
 *
 * Sans ce type, TypeScript refuse de mélanger par exemple :
 *   db.tx.messages[id].update(...)  (TransactionChunk<"messages">)
 *   db.tx.conversations[id].update(...)  (TransactionChunk<"conversations">)
 * dans le même tableau.
 */
export type AnyTransaction = TransactionChunk<
  AppSchema,
  keyof AppSchema["entities"]
>;
