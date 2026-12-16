import { ERROR_CODES, INTERVIEW_STATE_TRANSITIONS } from "@/constants";
import { AppError } from "@/lib/utils/api-response";
import type { InterviewSessionStatus } from "@/types";

export function canTransitionInterviewStatus(
  from: InterviewSessionStatus,
  to: InterviewSessionStatus,
): boolean {
  return INTERVIEW_STATE_TRANSITIONS[from].includes(to);
}

export function assertInterviewTransition(
  from: InterviewSessionStatus,
  to: InterviewSessionStatus,
): void {
  if (!canTransitionInterviewStatus(from, to)) {
    throw new AppError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Cannot transition interview session from ${from} to ${to}.`,
      409,
      { from, to },
    );
  }
}

export function isTerminalInterviewStatus(
  status: InterviewSessionStatus,
): boolean {
  return (
    status === "COMPLETED" ||
    status === "CANCELLED" ||
    status === "EXPIRED"
  );
}
