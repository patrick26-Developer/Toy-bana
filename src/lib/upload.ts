// src/lib/upload.ts
// Helper centralisé — plus de duplication dans les composants
import { db } from "@/lib/db";
import { uriToBlob } from "@/lib/utils";

export async function uploadToStorage(
  uri: string,
  storagePath: string,
  mimeType: string,
): Promise<{ fileId: string; fileUrl: string }> {
  const blob = await uriToBlob(uri);
  const fileName = storagePath.split("/").pop() || "file";
  const file = new File([blob], fileName, { type: mimeType });

  await db.storage.uploadFile(storagePath, file, { contentType: mimeType });

  const { data } = await db.queryOnce({
    $files: { $: { where: { path: storagePath } } },
  });

  const uploaded = data?.$files?.[0];
  if (!uploaded?.url || !uploaded?.id) {
    throw new Error("File not found after upload");
  }

  return { fileId: uploaded.id, fileUrl: uploaded.url };
}
