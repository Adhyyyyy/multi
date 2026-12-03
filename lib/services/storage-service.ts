import { createClient } from "@/lib/supabase/client";

/**
 * Uploads a file or blob to a Supabase storage bucket and returns its public URL.
 * Automatically falls back gracefully if storage is unreachable.
 */
export async function uploadMediaToStorage(
  bucketName: "patient-media-photos" | "patient-media-audio",
  filePath: string,
  file: File | Blob
): Promise<{ publicUrl: string; storagePath: string } | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: true,
      });

    if (error) {
      console.warn(`[Supabase Storage] Upload error to bucket ${bucketName}:`, error.message);
      return null;
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);

    return {
      publicUrl: publicUrlData.publicUrl,
      storagePath: data.path,
    };
  } catch (err) {
    console.warn("[Supabase Storage] Exception during upload:", err);
    return null;
  }
}

/**
 * Purges all uploaded storage objects belonging to a patient prefix (NFR-SEC-05 Right to be Forgotten).
 */
export async function purgePatientStorageFolder(patientId: string): Promise<void> {
  try {
    const supabase = createClient();
    for (const bucket of ["patient-media-photos", "patient-media-audio"] as const) {
      const { data: files } = await supabase.storage.from(bucket).list(patientId);
      if (files && files.length > 0) {
        const paths = files.map((f) => `${patientId}/${f.name}`);
        await supabase.storage.from(bucket).remove(paths);
      }
    }
  } catch (err) {
    console.warn("[Supabase Storage] Error purging patient storage folder:", err);
  }
}
