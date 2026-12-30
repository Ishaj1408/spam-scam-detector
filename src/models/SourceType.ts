import { AppError } from "../errors/AppError";

export enum SourceType {
  Email = "EMAIL",
  Phone = "PHONE",
  Url = "URL",
  Domain = "DOMAIN",
  PaymentId = "PAYMENT_ID",
}

export function parseSourceType(value: string): SourceType {
  const normalized = value.trim().toUpperCase();
  if (
    normalized === SourceType.Email ||
    normalized === SourceType.Phone ||
    normalized === SourceType.Url ||
    normalized === SourceType.Domain ||
    normalized === SourceType.PaymentId
  ) {
    return normalized;
  }

  throw new AppError("Source type must be EMAIL, PHONE, URL, DOMAIN, or PAYMENT_ID.");
}
