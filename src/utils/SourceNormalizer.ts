import { AppError } from "../errors/AppError";
import { SourceType } from "../models/SourceType";

export function normalizeSourceValue(sourceType: SourceType, value: string): string {
  const trimmedValue = value.trim();
  if (trimmedValue === "") {
    throw new AppError("Source value is required.");
  }

  if (sourceType === SourceType.Phone) {
    return trimmedValue.replace(/[\s-]/g, "");
  }

  return trimmedValue.toLowerCase();
}
