import { AppError } from "../errors/AppError";
import { SourceType } from "../models/SourceType";

export function normalizeSourceValue(sourceType: SourceType, value: string): string {
  const trimmedValue = value.trim();
  if (trimmedValue === "") {
    throw new AppError("Source value is required.");
  }

  if (sourceType === SourceType.Phone) {
    return normalizePhone(trimmedValue);
  }

  if (sourceType === SourceType.Url) {
    return normalizeUrl(trimmedValue);
  }

  return trimmedValue.toLowerCase();
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits === "") {
    throw new AppError("Source value is required.");
  }

  return digits;
}

function normalizeUrl(value: string): string {
  try {
    const parsedUrl = new URL(value);
    return `${parsedUrl.protocol}//${parsedUrl.host.toLowerCase()}${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
  } catch {
    return value;
  }
}
