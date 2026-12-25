import { AppError } from "../errors/AppError";

export enum ReportStatus {
  Pending = "PENDING",
  Confirmed = "CONFIRMED",
  Rejected = "REJECTED",
}

export function parseReportStatus(value: string): ReportStatus {
  const normalized = value.trim().toUpperCase();
  if (
    normalized === ReportStatus.Pending ||
    normalized === ReportStatus.Confirmed ||
    normalized === ReportStatus.Rejected
  ) {
    return normalized;
  }

  throw new AppError("Report status must be PENDING, CONFIRMED, or REJECTED.");
}
