import { isValidPhoneFormat } from "./PhoneValidators";
import { isValidUrlFormat } from "./UrlValidators";

const PAYMENT_ID_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export { isValidPhoneFormat, isValidUrlFormat };

export function isValidPaymentIdFormat(value: string): boolean {
  return PAYMENT_ID_PATTERN.test(value.trim());
}
