import { requireUser } from "@/lib/auth/session";
import { domainIdSchema, localeSchema } from "@/validators";
import {
  listUserResumes,
  uploadAndAnalyzeResume,
} from "@/services/resume/resume.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const resumes = await listUserResumes(user.id);
    return apiSuccess({ resumes }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to load resumes.");
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("resume:upload", user.id);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new AppError(
        ERROR_CODES.FILE_VALIDATION_ERROR,
        "Please upload a PDF resume file.",
        400,
      );
    }

    const domainParsed = domainIdSchema.safeParse(
      formData.get("domain") ?? user.primaryDomain,
    );
    const localeParsed = localeSchema.safeParse(
      formData.get("locale") ?? user.language,
    );

    const resume = await uploadAndAnalyzeResume({
      actor: { kind: "user", userId: user.id, email: user.email, user },
      file,
      targetDomain: domainParsed.success ? domainParsed.data : "fullstack",
      locale: localeParsed.success ? localeParsed.data : "en",
      requestId,
    });

    return apiSuccess(resume, 201, requestId);
  } catch (error) {
    return apiError(error, requestId, "Resume processing failed.");
  }
}
