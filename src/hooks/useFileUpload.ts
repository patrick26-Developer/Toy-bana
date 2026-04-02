// src/hooks/useFileUpload.ts
import { db } from "@/lib/db";
import { generateStoragePath, uriToBlob, validateFileSize } from "@/lib/utils";
import type { AnyTransaction, PickResult, UploadResult } from "@/types";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";

type ImageSource = "gallery" | "camera";

interface ImagePickOptions {
  allowsEditing?: boolean;
  aspect?: [number, number];
  quality?: number;
}

interface UseFileUploadReturn {
  pickImage: (
    source: ImageSource,
    options?: ImagePickOptions,
  ) => Promise<PickResult | null>;
  pickVideo: (source: ImageSource) => Promise<PickResult | null>;
  pickDocument: () => Promise<PickResult | null>;
  uploadFile: (
    uri: string,
    storagePath: string,
    mimeType: string,
  ) => Promise<UploadResult | null>;
  uploadAvatar: (source: ImageSource) => Promise<string | null>;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
  clearError: () => void;
}

export function useFileUpload(): UseFileUploadReturn {
  const { user } = db.useAuth();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const requestPermission = useCallback(
    async (source: ImageSource): Promise<boolean> => {
      const { status } =
        source === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        setError(
          source === "camera"
            ? "Camera permission denied"
            : "Gallery permission denied",
        );
        return false;
      }
      return true;
    },
    [],
  );

  const pickImage = useCallback(
    async (
      source: ImageSource,
      options?: ImagePickOptions,
    ): Promise<PickResult | null> => {
      setError(null);
      if (!(await requestPermission(source))) return null;

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              allowsEditing: options?.allowsEditing ?? false,
              aspect: options?.aspect,
              quality: options?.quality ?? 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              allowsEditing: options?.allowsEditing ?? false,
              aspect: options?.aspect,
              quality: options?.quality ?? 0.8,
            });

      if (result.canceled || !result.assets?.[0]) return null;
      const asset = result.assets[0];
      return {
        uri: asset.uri,
        fileName: asset.fileName || `image_${Date.now()}.jpg`,
        mimeType: asset.mimeType || "image/jpeg",
        fileSize: asset.fileSize || 0,
        width: asset.width,
        height: asset.height,
      };
    },
    [requestPermission],
  );

  const pickVideo = useCallback(
    async (source: ImageSource): Promise<PickResult | null> => {
      setError(null);
      if (!(await requestPermission(source))) return null;

      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["videos"],
              quality: 0.7,
              videoMaxDuration: 120,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["videos"],
              quality: 0.7,
            });

      if (result.canceled || !result.assets?.[0]) return null;
      const asset = result.assets[0];

      if (asset.fileSize && !validateFileSize(asset.fileSize)) {
        setError("File too large (max 25 MB)");
        return null;
      }

      return {
        uri: asset.uri,
        fileName: asset.fileName || `video_${Date.now()}.mp4`,
        mimeType: asset.mimeType || "video/mp4",
        fileSize: asset.fileSize || 0,
        width: asset.width,
        height: asset.height,
        duration: asset.duration ? asset.duration / 1000 : undefined,
      };
    },
    [requestPermission],
  );

  const pickDocument = useCallback(async (): Promise<PickResult | null> => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];

    if (asset.size && !validateFileSize(asset.size)) {
      setError("File too large (max 25 MB)");
      return null;
    }

    return {
      uri: asset.uri,
      fileName: asset.name,
      mimeType: asset.mimeType || "application/octet-stream",
      fileSize: asset.size || 0,
    };
  }, []);

  const uploadFile = useCallback(
    async (
      uri: string,
      storagePath: string,
      mimeType: string,
    ): Promise<UploadResult | null> => {
      if (!user) {
        setError("Not authenticated");
        return null;
      }

      setIsUploading(true);
      setUploadProgress(0);
      setError(null);

      try {
        setUploadProgress(0.1);
        const blob = await uriToBlob(uri);

        setUploadProgress(0.3);
        const fileName = storagePath.split("/").pop() || "file";
        const file = new File([blob], fileName, { type: mimeType });

        setUploadProgress(0.5);
        await db.storage.uploadFile(storagePath, file, {
          contentType: mimeType,
        });

        setUploadProgress(0.8);
        const { data: fileData } = await db.queryOnce({
          $files: { $: { where: { path: storagePath } } },
        });

        const uploaded = fileData?.$files?.[0];
        if (!uploaded?.url || !uploaded?.id) {
          throw new Error("File not found after upload");
        }

        setUploadProgress(1);
        return { fileId: uploaded.id, url: uploaded.url, path: storagePath };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed";
        setError(message);
        return null;
      } finally {
        setIsUploading(false);
        setTimeout(() => setUploadProgress(0), 500);
      }
    },
    [user],
  );

  const uploadAvatar = useCallback(
    async (source: ImageSource): Promise<string | null> => {
      if (!user) return null;

      const picked = await pickImage(source, {
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!picked) return null;

      const storagePath = generateStoragePath(user.id, "avatar", "avatar.jpg");
      const result = await uploadFile(picked.uri, storagePath, picked.mimeType);
      if (!result) return null;

      const txns: AnyTransaction[] = [
        db.tx.$users[user.id].update({
          avatarUrl: result.url,
        }) as AnyTransaction,
        db.tx.$users[user.id].link({
          avatarFile: result.fileId,
        }) as AnyTransaction,
      ];

      await db.transact(txns);
      return result.url;
    },
    [user, pickImage, uploadFile],
  );

  return {
    pickImage,
    pickVideo,
    pickDocument,
    uploadFile,
    uploadAvatar,
    isUploading,
    uploadProgress,
    error,
    clearError: useCallback(() => setError(null), []),
  };
}
