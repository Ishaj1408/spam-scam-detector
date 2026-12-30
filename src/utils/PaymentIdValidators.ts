const PAYMENT_ID_PATTERN =
  /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,254}[a-zA-Z0-9]@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function isValidPaymentIdFormat(value: string): boolean {
  return PAYMENT_ID_PATTERN.test(value.trim());
}
