import { isValidPhoneFormat } from "./PhoneValidators";

const PAYMENT_ID_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export { isValidPhoneFormat };

export function isValidUrlFormat(value: string): boolean {
  const trimmedValue = value.trim();
  if (!/^https?:\/\/\S+$/i.test(trimmedValue)) {
    return false;
  }

  try {
    const parsedUrl = new URL(trimmedValue);
    return parsedUrl.hostname !== "";
  } catch {
    return false;
  }
}

export function isValidPaymentIdFormat(value: string): boolean {
  return PAYMENT_ID_PATTERN.test(value.trim());
}
