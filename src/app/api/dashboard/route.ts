import { requireUser } from "@/lib/auth/session";
import { enforceRateLimit } from "@/lib/rate-limit";
import { paginationQuerySchema } from "@/validators";
import {
  getUserDashboardData,
  type DashboardHistoryFilter,
} from "@/services/dashboard/dashboard.service";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

const VALID_FILTERS = new Set<DashboardHistoryFilter>([
  "ALL",
  "COMPLETED",
  "IN_PROGRESS",
  "FAILED",
]);

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("dashboard:read", user.id);
    const { searchParams } = new URL(request.url);
    const parsed = paginationQuerySchema.safeParse({
      page: searchParams.get("page") ?? 1,
      pageSize: searchParams.get("pageSize") ?? 8,
    });

    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Invalid pagination parameters.",
        400,
      );
    }

    const rawStatus = (searchParams.get("status") ?? "ALL").toUpperCase();
    const statusFilter: DashboardHistoryFilter = VALID_FILTERS.has(
      rawStatus as DashboardHistoryFilter,
    )
      ? (rawStatus as DashboardHistoryFilter)
      : "ALL";

    const data = await getUserDashboardData({
      userId: user.id,
      page: parsed.data.page,
      pageSize: parsed.data.pageSize,
      statusFilter,
    });

    return apiSuccess(data, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to load dashboard.");
  }
}
