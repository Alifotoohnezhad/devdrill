import "server-only";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/config/environment";
import { sanitizeFileName } from "@/lib/security/sanitize";
import { logger } from "@/lib/logging/logger";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

let cachedSupabase: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  if (!cachedSupabase) {
    cachedSupabase = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
  }
  return cachedSupabase;
}

export function isStorageConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

export const SUPABASE_AVATAR_PREFIX = "supabase-avatar://";

export function extractSupabaseAvatarPath(
  storedImage: string | null | undefined,
): string | null {
  if (!storedImage || !storedImage.startsWith(SUPABASE_AVATAR_PREFIX)) {
    return null;
  }
  const filePath = storedImage.slice(SUPABASE_AVATAR_PREFIX.length).trim();
  return filePath.length > 0 ? filePath : null;
}

/**
 * Resolves a user's stored avatar value into a displayable URL.
 * Private Supabase avatar keys (`supabase-avatar://<path>`) are exchanged on demand
 * for fresh 1-hour signed URLs instead of persisting expiring URLs in the database.
 */
export async function resolveUserAvatarUrl(
  userId: string,
  storedImage: string | null | undefined,
): Promise<string | null> {
  if (!storedImage) return null;
  const avatarPath = extractSupabaseAvatarPath(storedImage);
  if (!avatarPath) {
    return storedImage;
  }
  return createShortLivedSignedUrl({
    bucket: "avatars",
    userId,
    filePath: avatarPath,
    expiresInSeconds: 60 * 60,
  });
}

/**
 * Generates a strict user-scoped storage path to prevent path traversal or cross-user access.
 */
export function buildOwnedObjectPath(
  userId: string,
  originalFileName: string,
): string {
  const safeName = sanitizeFileName(originalFileName);
  const nonce = crypto.randomUUID();
  return `${userId}/${nonce}-${safeName}`;
}

export function assertPathOwnedByUser(filePath: string, userId: string): void {
  if (!filePath.startsWith(`${userId}/`) || filePath.includes("..")) {
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      "Invalid or unauthorized storage path.",
      403,
    );
  }
}

export async function uploadPrivateFile(params: {
  bucket: "resumes" | "avatars";
  userId: string;
  originalFileName: string;
  mimeType: string;
  bytes: Uint8Array;
}): Promise<{ filePath: string; persistedInSupabase: boolean }> {
  const env = getServerEnv();
  const bucketName =
    params.bucket === "resumes"
      ? env.SUPABASE_RESUME_BUCKET
      : env.SUPABASE_AVATAR_BUCKET;
  const filePath = buildOwnedObjectPath(params.userId, params.originalFileName);

  const client = getSupabaseAdmin();
  if (!client) {
    return { filePath: `local-pending://${filePath}`, persistedInSupabase: false };
  }

  const { error } = await client.storage
    .from(bucketName)
    .upload(filePath, params.bytes, {
      contentType: params.mimeType,
      upsert: false,
    });

  if (error) {
    logger.error("storage.upload", "Supabase storage upload failed", {
      userId: params.userId,
      metadata: { bucket: bucketName, message: error.message },
    });
    throw new AppError(
      ERROR_CODES.STORAGE_ERROR,
      "Failed to upload file to private storage.",
      502,
    );
  }

  return { filePath, persistedInSupabase: true };
}

export async function createShortLivedSignedUrl(params: {
  bucket: "resumes" | "avatars";
  userId: string;
  filePath: string;
  expiresInSeconds?: number;
}): Promise<string | null> {
  if (params.filePath.startsWith("local-pending://")) return null;
  assertPathOwnedByUser(params.filePath, params.userId);

  const client = getSupabaseAdmin();
  if (!client) return null;

  const env = getServerEnv();
  const bucketName =
    params.bucket === "resumes"
      ? env.SUPABASE_RESUME_BUCKET
      : env.SUPABASE_AVATAR_BUCKET;

  const { data, error } = await client.storage
    .from(bucketName)
    .createSignedUrl(params.filePath, params.expiresInSeconds ?? 300);

  if (error || !data?.signedUrl) {
    logger.warn("storage.signedUrl", "Failed to create signed URL", {
      userId: params.userId,
      metadata: { bucket: bucketName, error: error?.message },
    });
    return null;
  }

  return data.signedUrl;
}

export async function deletePrivateFile(params: {
  bucket: "resumes" | "avatars";
  userId: string;
  filePath: string;
}): Promise<void> {
  if (params.filePath.startsWith("local-pending://")) return;
  assertPathOwnedByUser(params.filePath, params.userId);

  const client = getSupabaseAdmin();
  if (!client) return;

  const env = getServerEnv();
  const bucketName =
    params.bucket === "resumes"
      ? env.SUPABASE_RESUME_BUCKET
      : env.SUPABASE_AVATAR_BUCKET;

  const { error } = await client.storage
    .from(bucketName)
    .remove([params.filePath]);

  if (error) {
    logger.warn("storage.delete", "Failed to delete file from Supabase storage", {
      userId: params.userId,
      metadata: { bucket: bucketName, error: error.message },
    });
  }
}
