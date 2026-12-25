import { SourceType } from "../models/SourceType";
import { isValidEmail } from "./AuthValidators";
import { isValidPaymentIdFormat } from "./PaymentIdValidators";
import { isValidPhoneFormat } from "./PhoneValidators";
import { isValidUrlFormat } from "./UrlValidators";

export function isReportableSourceType(sourceType: SourceType): boolean {
  return (
    sourceType === SourceType.Email ||
    sourceType === SourceType.Phone ||
    sourceType === SourceType.Url ||
    sourceType === SourceType.PaymentId
  );
}

export function isValidReportValue(sourceType: SourceType, value: string): boolean {
  if (sourceType === SourceType.Email) {
    return isValidEmail(value);
  }
  if (sourceType === SourceType.Phone) {
    return isValidPhoneFormat(value);
  }
  if (sourceType === SourceType.Url) {
    return isValidUrlFormat(value);
  }
  if (sourceType === SourceType.PaymentId) {
    return isValidPaymentIdFormat(value);
  }

  return false;
}
