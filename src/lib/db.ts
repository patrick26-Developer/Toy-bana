// src/lib/db.ts
import { init } from "@instantdb/react-native";
import schema from "../../instant.schema";

const APP_ID = process.env.EXPO_PUBLIC_INSTANT_APP_ID;

if (!APP_ID) {
  throw new Error("EXPO_PUBLIC_INSTANT_APP_ID manquant dans .env");
}

export const db = init({ appId: APP_ID, schema });
export default db;
