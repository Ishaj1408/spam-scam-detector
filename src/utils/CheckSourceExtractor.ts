import { CheckInput } from "../models/CheckInput";
import { InputType } from "../models/InputType";
import { extractEmailDomain, extractUrlHost } from "./TextExtractors";
import { normalizeSourceValue } from "./SourceNormalizer";
import { SourceType } from "../models/SourceType";

export function sourceValueFromInput(input: CheckInput): string {
  if (input.inputType === InputType.Email) {
    return input.sender.trim().toLowerCase();
  }
  if (input.inputType === InputType.Phone) {
    return normalizeSourceValue(SourceType.Phone, input.phoneNumber);
  }
  if (input.inputType === InputType.Url) {
    return input.url.trim();
  }
  if (input.inputType === InputType.PaymentId) {
    return input.paymentId.trim().toLowerCase();
  }

  return "";
}

export function domainFromInput(input: CheckInput): string {
  if (input.inputType === InputType.Email) {
    return extractEmailDomain(input.sender);
  }
  if (input.inputType === InputType.Url) {
    return extractUrlHost(input.url);
  }

  return "";
}
