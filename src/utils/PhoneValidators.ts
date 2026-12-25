export function digitsOf(phoneNumber: string): string {
  return phoneNumber.replace(/\D/g, "");
}

export function isValidPhoneFormat(phoneNumber: string): boolean {
  const trimmed = phoneNumber.trim();
  if (!/^\+?[\d\s-]+$/.test(trimmed)) {
    return false;
  }

  const digitCount = digitsOf(trimmed).length;
  return digitCount >= 10 && digitCount <= 15;
}

export function countryCodeOf(phoneNumber: string): string {
  const trimmed = phoneNumber.trim();
  if (!trimmed.startsWith("+")) {
    return "";
  }

  return digitsOf(trimmed);
}
