// src/hooks/useProfilePhoto.ts
// ══════════════════════════════════════════════════════════════
// HOOK - Upload et mise à jour de la photo de profil
// ══════════════════════════════════════════════════════════════

import { db } from "@/lib/db";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";

type ImageSource = "gallery" | "camera";

interface UseProfilePhotoReturn {
  updateProfilePhoto: (source: ImageSource) => Promise<string | null>;
  removeProfilePhoto: () => Promise<void>;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
  clearError: () => void;
}

async function uriToBlob(uri: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response as Blob);
    xhr.onerror = () => reject(new Error("Cannot read file"));
    xhr.responseType = "blob";
    xhr.open("GET", uri, true);
    xhr.send(null);
  });
}

export function useProfilePhoto(): UseProfilePhotoReturn {
  const { user } = db.useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const requestPermission = useCallback(
    async (source: ImageSource): Promise<boolean> => {
      if (source === "camera") {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        return status === "granted";
      }
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      return status === "granted";
    },
    [],
  );

  const updateProfilePhoto = useCallback(
    async (source: ImageSource): Promise<string | null> => {
      if (!user) {
        setError("Non connecté");
        return null;
      }

      setError(null);

      const hasPermission = await requestPermission(source);
      if (!hasPermission) {
        setError(
          source === "camera"
            ? "Permission caméra refusée"
            : "Permission galerie refusée",
        );
        return null;
      }

      try {
        const pickerOptions: ImagePicker.ImagePickerOptions = {
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        };

        const result =
          source === "camera"
            ? await ImagePicker.launchCameraAsync(pickerOptions)
            : await ImagePicker.launchImageLibraryAsync(pickerOptions);

        if (result.canceled || !result.assets?.[0]) return null;

        const asset = result.assets[0];

        setIsUploading(true);
        setUploadProgress(0.1);

        // Convertir URI en Blob
        const blob = await uriToBlob(asset.uri);
        setUploadProgress(0.3);

        // Créer un fichier avec timestamp pour éviter le cache
        const timestamp = Date.now();
        const storagePath = `${user.id}/avatar_${timestamp}.jpg`;
        const mimeType = asset.mimeType || "image/jpeg";
        const fileName = `avatar_${timestamp}.jpg`;

        const file = new File([blob], fileName, { type: mimeType });

        setUploadProgress(0.5);

        // Upload vers InstantDB Storage
        await db.storage.uploadFile(storagePath, file, {
          contentType: mimeType,
        });

        setUploadProgress(0.7);

        // Récupérer l'URL du fichier uploadé
        const { data: fileData } = await db.queryOnce({
          $files: {
            $: { where: { path: storagePath } },
          },
        });

        const uploadedFile = fileData?.$files?.[0];
        if (!uploadedFile?.url || !uploadedFile?.id) {
          throw new Error("File not found after upload");
        }

        setUploadProgress(0.85);

        // Mettre à jour le profil utilisateur avec la nouvelle URL
        // ET lier le fichier à l'utilisateur
        await db.transact([
          db.tx.$users[user.id].update({
            avatarUrl: uploadedFile.url,
          }),
          db.tx.$users[user.id].link({
            avatarFile: uploadedFile.id,
          }),
        ]);

        setUploadProgress(1);

        return uploadedFile.url;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Erreur lors de l'upload";
        console.error("Profile photo upload error:", err);
        setError(message);
        return null;
      } finally {
        setIsUploading(false);
        setTimeout(() => setUploadProgress(0), 600);
      }
    },
    [user, requestPermission],
  );

  const removeProfilePhoto = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      await db.transact(
        db.tx.$users[user.id].update({
          avatarUrl: null,
        }),
      );
    } catch (err) {
      console.error("Remove profile photo error:", err);
      setError("Erreur lors de la suppression");
    }
  }, [user]);

  return {
    updateProfilePhoto,
    removeProfilePhoto,
    isUploading,
    uploadProgress,
    error,
    clearError: () => setError(null),
  };
}
