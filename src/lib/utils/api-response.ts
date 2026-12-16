import { NextResponse } from "next/server";
import { ERROR_CODES, type ErrorCode } from "@/constants";
import { logger } from "@/lib/logging/logger";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: ErrorCode;
  public readonly details?: unknown;

  constructor(
    errorCode: ErrorCode,
    message: string,
    statusCode = 400,
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function isDatabaseConnectivityError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; name?: string; message?: string };
  const code = err.code ?? "";
  const name = err.name ?? "";
  const msg = (err.message ?? "").toLowerCase();

  if (
    code === "P1001" ||
    code === "P1002" ||
    code === "P1003" ||
    code === "P1008" ||
    code === "P1017" ||
    code === "P2021" ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT"
  ) {
    return true;
  }

  if (
    name === "PrismaClientInitializationError" ||
    msg.includes("timeout expired") ||
    msg.includes("can't reach database server") ||
    msg.includes("connection terminated unexpectedly") ||
    msg.includes("does not exist in the current database")
  ) {
    return true;
  }

  return false;
}

export function apiSuccess<T>(
  data: T,
  status = 200,
  requestId = createRequestId(),
  headers?: HeadersInit,
) {
  return NextResponse.json(
    {
      success: true as const,
      data,
      requestId,
    },
    {
      status,
      headers: {
        "X-Request-Id": requestId,
        ...headers,
      },
    },
  );
}

export function apiError(
  error: unknown,
  requestId = createRequestId(),
  fallbackMessage = "An unexpected error occurred.",
) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false as const,
        errorCode: error.errorCode,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
        requestId,
      },
      {
        status: error.statusCode,
        headers: { "X-Request-Id": requestId },
      },
    );
  }

  if (isDatabaseConnectivityError(error)) {
    logger.error("api.database", "Database connectivity or schema error", {
      requestId,
      metadata: { error },
    });
    return NextResponse.json(
      {
        success: false as const,
        errorCode: ERROR_CODES.DATABASE_UNAVAILABLE,
        message: "Service temporarily unavailable.",
        requestId,
      },
      {
        status: 503,
        headers: { "X-Request-Id": requestId },
      },
    );
  }

  logger.error("api.unhandled", "Unhandled API error", {
    requestId,
    metadata: { error },
  });

  return NextResponse.json(
    {
      success: false as const,
      errorCode: ERROR_CODES.INTERNAL_ERROR,
      message: fallbackMessage,
      requestId,
    },
    {
      status: 500,
      headers: { "X-Request-Id": requestId },
    },
  );
}
