import { requireUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { getServerEnv } from "@/config/environment";
import { detectImageMimeFromBytes } from "@/lib/security/sanitize";
import {
  createShortLivedSignedUrl,
  uploadPrivateFile,
} from "@/services/storage/storage.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("profile:update", `avatar:${user.id}`);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError(
        ERROR_CODES.FILE_VALIDATION_ERROR,
        "Please select an image file to upload.",
        400,
      );
    }

    const env = getServerEnv();
    const maxBytes = env.MAX_AVATAR_SIZE_MB * 1024 * 1024;
    if (file.size <= 0 || file.size > maxBytes) {
      throw new AppError(
        ERROR_CODES.AVATAR_TOO_LARGE,
        `Image size must be under ${env.MAX_AVATAR_SIZE_MB}MB.`,
        400,
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedMime = detectImageMimeFromBytes(bytes);
    if (!detectedMime) {
      throw new AppError(
        ERROR_CODES.AVATAR_INVALID_FORMAT,
        "Unsupported image format.",
        400,
      );
    }

    const uploaded = await uploadPrivateFile({
      bucket: "avatars",
      userId: user.id,
      originalFileName: file.name || "avatar.png",
      mimeType: detectedMime,
      bytes,
    });

    let imageUrl: string;
    if (uploaded.persistedInSupabase) {
      const signed = await createShortLivedSignedUrl({
        bucket: "avatars",
        userId: user.id,
        filePath: uploaded.filePath,
        expiresInSeconds: 60 * 60 * 24 * 7,
      });
      imageUrl =
        signed ??
        `data:${detectedMime};base64,${Buffer.from(bytes).toString("base64")}`;
    } else {
      // Safe validated base64 data URI when Supabase Storage is not configured yet
      imageUrl = `data:${detectedMime};base64,${Buffer.from(bytes).toString("base64")}`;
    }

    const prisma = getPrisma();
    await prisma.user.update({
      where: { id: user.id },
      data: { image: imageUrl },
    });

    return apiSuccess({ image: imageUrl }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to upload avatar.");
  }
}

export async function DELETE() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const prisma = getPrisma();
    await prisma.user.update({
      where: { id: user.id },
      data: { image: null },
    });
    return apiSuccess({ image: null }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to remove avatar.");
  }
}
