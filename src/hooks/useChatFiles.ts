// src/hooks/useChatFiles.ts
// ══════════════════════════════════════════════════════════════
// HOOK - Envoi de fichiers dans le chat (images + documents)
// ══════════════════════════════════════════════════════════════

import { db } from "@/lib/db";
import type { SharedFileType } from "@/types";
import { id } from "@instantdb/react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";

// ── Types locaux ──
type ImageSource = "gallery" | "camera";

interface SendFileResult {
  messageId: string;
  fileUrl: string;
}

interface UseChatFilesReturn {
  sendImage: (source: ImageSource) => Promise<SendFileResult | null>;
  sendDocument: () => Promise<SendFileResult | null>;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
  clearError: () => void;
}

// ── Helper : convertir URI local en Blob ──
async function uriToBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => resolve(xhr.response as Blob);
      xhr.onerror = () => reject(new Error("Impossible de lire le fichier"));
      xhr.responseType = "blob";
      xhr.open("GET", uri, true);
      xhr.send(null);
    } catch (err) {
      reject(err);
    }
  });
}

// ── Helper : emoji selon le type MIME ──
function getDocEmoji(mimeType: string): string {
  if (mimeType.includes("pdf")) return "📄";
  if (mimeType.includes("word") || mimeType.includes("document")) return "📝";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "📊";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint"))
    return "📽️";
  if (mimeType.includes("zip") || mimeType.includes("rar")) return "🗜️";
  return "📎";
}

export function useChatFiles(
  conversationId: string | undefined,
): UseChatFilesReturn {
  const { user } = db.useAuth();

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // ══════════════════════════════════════════
  // DEMANDER LES PERMISSIONS
  // ══════════════════════════════════════════
  const requestPermission = async (source: ImageSource): Promise<boolean> => {
    if (source === "camera") {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        setError("Permission caméra refusée.");
        return false;
      }
    } else {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        setError("Permission galerie refusée.");
        return false;
      }
    }
    return true;
  };

  // ══════════════════════════════════════════
  // UPLOAD VERS INSTANTDB STORAGE
  // ══════════════════════════════════════════
  const uploadToStorage = async (
    uri: string,
    storagePath: string,
    fileName: string,
    mimeType: string,
  ): Promise<{ fileUrl: string; fileId: string }> => {
    const blob = await uriToBlob(uri);
    const file = new File([blob], fileName, { type: mimeType });

    await db.storage.uploadFile(storagePath, file, {
      contentType: mimeType,
    });

    // Récupérer l'URL et l'ID du fichier uploadé
    const { data: fileData } = await db.queryOnce({
      $files: {
        $: { where: { path: storagePath } },
      },
    });

    const uploadedFile = fileData?.$files?.[0];
    if (!uploadedFile?.url || !uploadedFile?.id) {
      throw new Error("Fichier non trouvé après upload");
    }

    return { fileUrl: uploadedFile.url, fileId: uploadedFile.id };
  };

  // ══════════════════════════════════════════
  // ENVOYER UNE IMAGE
  // ══════════════════════════════════════════
  const sendImage = useCallback(
    async (source: ImageSource): Promise<SendFileResult | null> => {
      if (!user || !conversationId) return null;
      setError(null);

      // Permissions
      const hasPermission = await requestPermission(source);
      if (!hasPermission) return null;

      // Sélectionner l'image
      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              quality: 0.8,
              allowsEditing: false,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              quality: 0.8,
              allowsEditing: false,
            });

      if (result.canceled || !result.assets?.[0]) return null;

      const asset = result.assets[0];

      setIsUploading(true);
      setUploadProgress(0.1);

      try {
        const timestamp = Date.now();
        const fileName = asset.fileName || `image_${timestamp}.jpg`;
        const storagePath = `${user.id}/chat/${conversationId}/${timestamp}_${fileName}`;
        const mimeType = asset.mimeType || "image/jpeg";

        setUploadProgress(0.3);

        // Upload
        const { fileUrl, fileId } = await uploadToStorage(
          asset.uri,
          storagePath,
          fileName,
          mimeType,
        );

        setUploadProgress(0.7);

        // Créer le message + métadonnées
        const messageId = id();
        const sharedFileId = id();
        const now = Date.now();
        const fileType: SharedFileType = "image";

        await db.transact([
          db.tx.messages[messageId]
            .update({
              content: fileUrl,
              type: fileType,
              createdAt: now,
              mimeType,
              fileName,
              fileSize: asset.fileSize || 0,
              metadata: JSON.stringify({
                width: asset.width,
                height: asset.height,
              }),
            })
            .link({
              conversation: conversationId,
              author: user.id,
              attachments: fileId,
            }),

          db.tx.sharedFiles[sharedFileId]
            .update({
              type: fileType,
              fileName,
              fileSize: asset.fileSize || 0,
              mimeType,
              width: asset.width || 0,
              height: asset.height || 0,
              downloadUrl: fileUrl,
              createdAt: now,
            })
            .link({
              file: fileId,
              conversation: conversationId,
              sender: user.id,
              message: messageId,
            }),

          db.tx.conversations[conversationId].update({
            updatedAt: now,
            lastMessageContent: "📷 Photo",
            lastMessageAuthor: user.email?.split("@")[0] || "Utilisateur",
            lastMessageAt: now,
          }),
        ]);

        setUploadProgress(1);
        return { messageId, fileUrl };
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Erreur lors de l'envoi de l'image.";
        console.error("Erreur envoi image:", err);
        setError(message);
        return null;
      } finally {
        setIsUploading(false);
        setTimeout(() => setUploadProgress(0), 500);
      }
    },
    [user, conversationId],
  );

  // ══════════════════════════════════════════
  // ENVOYER UN DOCUMENT
  // ══════════════════════════════════════════
  const sendDocument = useCallback(async (): Promise<SendFileResult | null> => {
    if (!user || !conversationId) return null;
    setError(null);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) return null;

      const asset = result.assets[0];

      // Validation de la taille (max 25 Mo)
      const MAX_FILE_SIZE = 25 * 1024 * 1024;
      if (asset.size && asset.size > MAX_FILE_SIZE) {
        setError("Le fichier est trop volumineux (max 25 Mo).");
        return null;
      }

      setIsUploading(true);
      setUploadProgress(0.1);

      const timestamp = Date.now();
      const storagePath = `${user.id}/chat/${conversationId}/${timestamp}_${asset.name}`;
      const mimeType = asset.mimeType || "application/octet-stream";

      setUploadProgress(0.3);

      // Upload
      const { fileUrl, fileId } = await uploadToStorage(
        asset.uri,
        storagePath,
        asset.name,
        mimeType,
      );

      setUploadProgress(0.7);

      const messageId = id();
      const sharedFileId = id();
      const now = Date.now();
      const fileType: SharedFileType = "document";
      const docEmoji = getDocEmoji(mimeType);

      await db.transact([
        db.tx.messages[messageId]
          .update({
            content: fileUrl,
            type: fileType,
            createdAt: now,
            mimeType,
            fileName: asset.name,
            fileSize: asset.size || 0,
          })
          .link({
            conversation: conversationId,
            author: user.id,
            attachments: fileId,
          }),

        db.tx.sharedFiles[sharedFileId]
          .update({
            type: fileType,
            fileName: asset.name,
            fileSize: asset.size || 0,
            mimeType,
            downloadUrl: fileUrl,
            createdAt: now,
          })
          .link({
            file: fileId,
            conversation: conversationId,
            sender: user.id,
            message: messageId,
          }),

        db.tx.conversations[conversationId].update({
          updatedAt: now,
          lastMessageContent: `${docEmoji} ${asset.name}`,
          lastMessageAuthor: user.email?.split("@")[0] || "Utilisateur",
          lastMessageAt: now,
        }),
      ]);

      setUploadProgress(1);
      return { messageId, fileUrl };
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Erreur lors de l'envoi du document.";
      console.error("Erreur envoi document:", err);
      setError(message);
      return null;
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 500);
    }
  }, [user, conversationId]);

  return {
    sendImage,
    sendDocument,
    isUploading,
    uploadProgress,
    error,
    clearError: () => setError(null),
  };
}
