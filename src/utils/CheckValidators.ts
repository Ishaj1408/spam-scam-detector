const PHONE_PATTERN = /^\+?[\d\s-]+$/;
const PAYMENT_ID_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function isValidPhoneFormat(phoneNumber: string): boolean {
  const trimmed = phoneNumber.trim();
  if (!PHONE_PATTERN.test(trimmed)) {
    return false;
  }

  const digitCount = trimmed.replace(/\D/g, "").length;
  return digitCount >= 10 && digitCount <= 15;
}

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
