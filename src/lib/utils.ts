// src/lib/utils.ts
import type { Language } from "@/i18n";
import type { MessageType } from "@/types";
import {
  differenceInDays,
  differenceInHours,
  differenceInMinutes,
  format,
  isToday,
  isYesterday,
  Locale,
} from "date-fns";
import { enUS, fr } from "date-fns/locale";

const LOCALES: Record<Language, Locale> = { fr, en: enUS };

// ══════════════════════════════════════════════════════════════
// COULEURS — Helper opacity (élimine la concaténation hex)
// ══════════════════════════════════════════════════════════════

export function withOpacity(color: string, opacity: number): string {
  if (color.startsWith("rgba")) {
    return color.replace(/[\d.]+\)$/, `${opacity})`);
  }
  if (color.startsWith("rgb")) {
    return color.replace("rgb", "rgba").replace(")", `, ${opacity})`);
  }
  // Hex → rgba
  const hex = color.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

// ══════════════════════════════════════════════════════════════
// DATES
// ══════════════════════════════════════════════════════════════

export function formatRelativeTime(
  timestamp: number | string,
  lang: Language = "fr",
): string {
  const date =
    typeof timestamp === "string" ? new Date(timestamp) : new Date(timestamp);
  const now = new Date();
  const locale = LOCALES[lang];

  const diffMinutes = differenceInMinutes(now, date);
  const diffHours = differenceInHours(now, date);
  const diffDays = differenceInDays(now, date);

  if (diffMinutes < 1) return lang === "fr" ? "À l'instant" : "Just now";
  if (diffMinutes < 60) return `${diffMinutes} min`;
  if (isToday(date)) return format(date, "HH:mm");
  if (isYesterday(date)) return lang === "fr" ? "Hier" : "Yesterday";
  if (diffDays < 7) return format(date, "EEE", { locale });
  return format(date, "dd/MM", { locale });
}

export function formatLastSeen(
  timestamp: number | string,
  lang: Language = "fr",
): string {
  const date =
    typeof timestamp === "string" ? new Date(timestamp) : new Date(timestamp);
  const now = new Date();
  const diffMin = differenceInMinutes(now, date);

  if (diffMin < 2) return lang === "fr" ? "en ligne" : "online";

  const timeStr = format(date, "HH:mm");
  const locale = LOCALES[lang];

  if (isToday(date)) {
    return lang === "fr"
      ? `vu aujourd'hui à ${timeStr}`
      : `seen today at ${timeStr}`;
  }
  if (isYesterday(date)) {
    return lang === "fr"
      ? `vu hier à ${timeStr}`
      : `seen yesterday at ${timeStr}`;
  }
  const dateStr = format(date, "dd/MM", { locale });
  return lang === "fr"
    ? `vu le ${dateStr} à ${timeStr}`
    : `seen ${dateStr} at ${timeStr}`;
}

export function formatMessageTime(timestamp: number): string {
  return format(new Date(timestamp), "HH:mm");
}

export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// ══════════════════════════════════════════════════════════════
// TEXTE
// ══════════════════════════════════════════════════════════════

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trimEnd() + "…";
}

// ══════════════════════════════════════════════════════════════
// FICHIERS — Source unique (plus de duplication)
// ══════════════════════════════════════════════════════════════

export function formatFileSize(bytes: number, lang: Language = "fr"): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes =
    lang === "fr" ? ["o", "Ko", "Mo", "Go"] : ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function getDocIcon(mimeType: string): string {
  if (mimeType.includes("pdf")) return "📄";
  if (mimeType.includes("word") || mimeType.includes("document")) return "📝";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "📊";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
    return "📽️";
  if (mimeType.includes("zip") || mimeType.includes("rar")) return "🗜️";
  if (mimeType.includes("audio")) return "🎵";
  if (mimeType.includes("video")) return "🎥";
  return "📎";
}

export function getDocColor(mimeType: string): string {
  if (mimeType.includes("pdf")) return "#E74C3C";
  if (mimeType.includes("word") || mimeType.includes("document"))
    return "#2B579A";
  if (mimeType.includes("sheet") || mimeType.includes("excel"))
    return "#217346";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
    return "#D24726";
  return "#6B7280";
}

export function getMessagePreview(
  type: MessageType | string,
  content: string,
  lang: Language = "fr",
): string {
  const previews: Record<string, Record<Language, string>> = {
    image: { fr: "📷 Photo", en: "📷 Photo" },
    video: { fr: "🎥 Vidéo", en: "🎥 Video" },
    audio: { fr: "🎵 Audio", en: "🎵 Audio" },
    voice: { fr: "🎤 Message vocal", en: "🎤 Voice message" },
    document: { fr: "📄 Document", en: "📄 Document" },
    system: { fr: content, en: content },
  };
  if (previews[type]) return previews[type][lang];
  return truncateText(content, 50);
}

// ══════════════════════════════════════════════════════════════
// UPLOAD HELPER — Source unique (élimine 3 copies de uriToBlob)
// ══════════════════════════════════════════════════════════════

export async function uriToBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as Blob);
    xhr.onerror = () => reject(new Error("Failed to read file"));
    xhr.responseType = "blob";
    xhr.open("GET", uri, true);
    xhr.send(null);
  });
}

export function generateStoragePath(
  userId: string,
  folder: string,
  fileName: string,
): string {
  const timestamp = Date.now();
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${userId}/${folder}/${timestamp}_${sanitized}`;
}

// ══════════════════════════════════════════════════════════════
// VALIDATION
// ══════════════════════════════════════════════════════════════

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isValidPhone(value: string): boolean {
  return /^\+?[\d\s\-()]{6,20}$/.test(value);
}

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export function validateFileSize(bytes: number): boolean {
  return bytes <= MAX_FILE_SIZE;
}

// ══════════════════════════════════════════════════════════════
// INITIALES & COULEURS AVATAR
// ══════════════════════════════════════════════════════════════

const AVATAR_COLORS = [
  "#1877F2",
  "#25D366",
  "#833AB4",
  "#0891B2",
  "#4F46E5",
  "#0D9488",
  "#2563EB",
  "#7C3AED",
  "#128C7E",
  "#059669",
  "#1E40AF",
  "#6D28D9",
] as const;

export function getInitials(name: string): string {
  if (!name?.trim()) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function getColorForName(name: string): string {
  if (!name) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
