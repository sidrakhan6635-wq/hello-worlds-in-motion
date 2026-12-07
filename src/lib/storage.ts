import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SAMPLE_ASSETS } from "./sample-assets";

const STORAGE_PREFIX = "storage:";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function uploadImageToMedia(
  userId: string,
  folder: "avatars" | "covers" | "posts" | "messages",
  file: File,
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be smaller than 10 MB.");
  }
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return `${STORAGE_PREFIX}${path}`;
}

export async function resolveStorageUrl(rawUrl?: string | null): Promise<string | null> {
  if (!rawUrl) return null;
  if (rawUrl.startsWith("asset:")) return SAMPLE_ASSETS[rawUrl] ?? null;
  if (!rawUrl.startsWith(STORAGE_PREFIX)) return rawUrl;

  const path = rawUrl.slice(STORAGE_PREFIX.length);
  const { data, error } = await supabase.storage.from("media").createSignedUrl(path, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export function useMediaUrl(rawUrl?: string | null): string | null {
  const isImmediate =
    !rawUrl || rawUrl.startsWith("asset:") || !rawUrl.startsWith(STORAGE_PREFIX);
  const immediateUrl = rawUrl
    ? rawUrl.startsWith("asset:")
      ? (SAMPLE_ASSETS[rawUrl] ?? null)
      : rawUrl.startsWith(STORAGE_PREFIX)
        ? null
        : rawUrl
    : null;

  const { data } = useQuery({
    queryKey: ["signed-media", rawUrl],
    queryFn: () => resolveStorageUrl(rawUrl),
    enabled: !isImmediate,
    staleTime: 45 * 60 * 1000,
    gcTime: 50 * 60 * 1000,
  });

  return isImmediate ? immediateUrl : (data ?? null);
}