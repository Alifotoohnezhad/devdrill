import "server-only";
import { extractText } from "unpdf";
import { getPrisma } from "@/lib/db";
import { getServerEnv } from "@/config/environment";
import {
  hasPdfMagicBytes,
  sanitizeFileName,
  wrapUntrustedContent,
} from "@/lib/security/sanitize";
import {
  detectResumeLanguageProfile,
  normalizeExtractedPdfText,
  type ResumeLanguageProfile,
} from "@/services/resume/pdf-text-normalizer";
import {
  deletePrivateFile,
  uploadPrivateFile,
} from "@/services/storage/storage.service";
import { runResumeATSAnalysis } from "@/services/ai/interview-ai.service";
import { assertResumeOwnership, type AuthenticatedActor } from "@/lib/auth/session";
import { recordAuditLog } from "@/services/auth/audit.service";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";
import type { DomainId, Locale } from "@/types";

export { detectResumeLanguageProfile, normalizeExtractedPdfText, type ResumeLanguageProfile };

const PDF_PARSE_TIMEOUT_MS = 12_000;

async function extractPdfWithTimeout(
  bytes: Uint8Array,
  timeoutMs: number,
): Promise<{ text: string; totalPages: number }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("PDF_PARSE_TIMEOUT")),
      timeoutMs,
    );
  });

  try {
    // Extract page-by-page first to preserve clean page boundaries for multi-page resumes
    const extraction = await Promise.race([
      extractText(bytes, { mergePages: false }),
      timeoutPromise,
    ]);
    const rawText = Array.isArray(extraction.text)
      ? extraction.text
          .map((page, idx) =>
            extraction.text.length > 1
              ? `--- Page ${idx + 1} ---\n${page}`
              : String(page ?? ""),
          )
          .join("\n\n")
      : String(extraction.text ?? "");
    return {
      text: rawText,
      totalPages:
        typeof extraction.totalPages === "number" ? extraction.totalPages : 1,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function uploadAndAnalyzeResume(params: {
  actor: AuthenticatedActor;
  file: File;
  targetDomain: DomainId;
  locale: Locale;
  requestId: string;
}) {
  const env = getServerEnv();
  const maxBytes = env.MAX_RESUME_SIZE_MB * 1024 * 1024;
  const safeName = sanitizeFileName(params.file.name || "resume.pdf");

  if (!safeName.toLowerCase().endsWith(".pdf")) {
    throw new AppError(
      ERROR_CODES.RESUME_INVALID_PDF,
      "Only PDF (.pdf) resume files are supported.",
      400,
    );
  }

  if (params.file.size <= 0 || params.file.size > maxBytes) {
    throw new AppError(
      ERROR_CODES.RESUME_TOO_LARGE,
      `Resume PDF must be smaller than ${env.MAX_RESUME_SIZE_MB}MB.`,
      400,
    );
  }

  const bytes = new Uint8Array(await params.file.arrayBuffer());

  // Never trust browser-supplied MIME type: verify PDF magic bytes (%PDF-)
  if (!hasPdfMagicBytes(bytes)) {
    throw new AppError(
      ERROR_CODES.RESUME_INVALID_PDF,
      "Invalid PDF file signature. Please upload a valid, unencrypted PDF.",
      400,
    );
  }

  // Extract text server-side via unpdf with hard timeout and page-count cap
  let normalizedText = "";
  try {
    const extracted = await extractPdfWithTimeout(bytes, PDF_PARSE_TIMEOUT_MS);
    if (extracted.totalPages > env.MAX_RESUME_PAGES) {
      throw new AppError(
        ERROR_CODES.RESUME_TOO_MANY_PAGES,
        `Resume PDF exceeds maximum allowed page count (${env.MAX_RESUME_PAGES} pages).`,
        400,
      );
    }
    normalizedText = normalizeExtractedPdfText(extracted.text);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && error.message === "PDF_PARSE_TIMEOUT") {
      throw new AppError(
        ERROR_CODES.RESUME_PARSE_TIMEOUT,
        "PDF processing timed out. Please upload a simpler or smaller PDF.",
        408,
      );
    }
    throw new AppError(
      ERROR_CODES.RESUME_INVALID_PDF,
      "Could not parse this PDF. Ensure it is not password-protected or corrupted.",
      400,
    );
  }

  if (normalizedText.length < 40) {
    throw new AppError(
      ERROR_CODES.RESUME_EMPTY_TEXT,
      "No readable text was found in this PDF. Scanned image-only PDFs are not supported.",
      400,
    );
  }

  const resumeLanguageProfile = detectResumeLanguageProfile(normalizedText);

  // Upload to private storage bucket
  const uploaded = await uploadPrivateFile({
    bucket: "resumes",
    userId: params.actor.userId,
    originalFileName: safeName,
    mimeType: "application/pdf",
    bytes,
  });

  const prisma = getPrisma();
  const resume = await prisma.resume.create({
    data: {
      userId: params.actor.userId,
      filePath: uploaded.filePath,
      originalFileName: safeName,
      mimeType: "application/pdf",
      fileSize: params.file.size,
      extractedText: normalizedText,
      detectedSkills: [],
      detectedProjects: [],
      atsSuggestions: [],
      processingStatus: "PROCESSING",
    },
  });

  const { wrapped, injectionSignalsDetected } = wrapUntrustedContent(
    "UNTRUSTED_RESUME_DATA",
    normalizedText,
    18_000,
  );

  if (injectionSignalsDetected > 0) {
    await recordAuditLog({
      action: "SECURITY_PROMPT_INJECTION_DETECTED",
      userId: params.actor.userId,
      actorEmail: params.actor.email,
      metadata: {
        source: "resume",
        resumeId: resume.id,
        signalCount: injectionSignalsDetected,
      },
    });
  }

  try {
    const analysis = await runResumeATSAnalysis({
      actor: params.actor,
      requestId: params.requestId,
      targetDomain: params.targetDomain,
      locale: params.locale,
      resumeLanguageProfile,
      wrappedResumeData: wrapped,
    });

    const updated = await prisma.resume.update({
      where: { id: resume.id },
      data: {
        detectedSkills: analysis.detectedSkills,
        detectedProjects: analysis.detectedProjects,
        atsScore: analysis.atsScore,
        atsSuggestions: analysis.atsSuggestions,
        atsBreakdown: analysis.atsBreakdown,
        processingStatus: "COMPLETED",
        errorMessage: null,
      },
      select: {
        id: true,
        originalFileName: true,
        fileSize: true,
        detectedSkills: true,
        detectedProjects: true,
        atsScore: true,
        atsSuggestions: true,
        atsBreakdown: true,
        processingStatus: true,
        createdAt: true,
      },
    });

    return updated;
  } catch (error) {
    const message =
      error instanceof AppError
        ? error.message
        : "ATS analysis could not be completed.";

    await prisma.resume.update({
      where: { id: resume.id },
      data: {
        processingStatus: "FAILED",
        errorMessage: message,
      },
    });

    throw error;
  }
}

export async function listUserResumes(userId: string) {
  const prisma = getPrisma();
  return prisma.resume.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      originalFileName: true,
      fileSize: true,
      detectedSkills: true,
      detectedProjects: true,
      atsScore: true,
      atsSuggestions: true,
      atsBreakdown: true,
      processingStatus: true,
      errorMessage: true,
      createdAt: true,
    },
  });
}

export async function deleteUserResume(resumeId: string, userId: string) {
  const resume = await assertResumeOwnership(resumeId, userId);

  await deletePrivateFile({
    bucket: "resumes",
    userId,
    filePath: resume.filePath,
  });

  const prisma = getPrisma();
  await prisma.resume.delete({ where: { id: resume.id } });

  await recordAuditLog({
    action: "RESUME_DELETED",
    userId,
    metadata: { resumeId },
  });

  return { deleted: true };
}
