import { getIntegrationStatus } from "@/config/environment";
import { apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function GET() {
  const requestId = createRequestId();
  const status = getIntegrationStatus();
  return apiSuccess(
    {
      github: status.githubOAuth,
      google: status.googleOAuth,
    },
    200,
    requestId,
  );
}
