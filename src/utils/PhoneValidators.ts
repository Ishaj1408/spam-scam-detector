const COUNTRY_CODE_PREFIXES = [
  "971",
  "91",
  "61",
  "44",
  "1",
].sort((left, right) => right.length - left.length);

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
  const digits = digitsOf(trimmed);
  if (digits === "") {
    return "";
  }

  const matchedCode = COUNTRY_CODE_PREFIXES.find(
    (code) => digits.startsWith(code) && digits.length > code.length
  );
  if (
    matchedCode &&
    (trimmed.startsWith("+") || digits.length >= matchedCode.length + 10)
  ) {
    return matchedCode;
  }

  if (trimmed.startsWith("+")) {
    return digits.slice(0, Math.min(3, digits.length));
  }

  return "";
}

export function nationalDigitsOf(phoneNumber: string): string {
  const digits = digitsOf(phoneNumber);
  const countryCode = countryCodeOf(phoneNumber);
  if (countryCode !== "" && digits.startsWith(countryCode)) {
    return digits.slice(countryCode.length);
  }

  return digits;
}
