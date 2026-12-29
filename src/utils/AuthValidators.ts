const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_LETTER = /[A-Za-z]/;
const HAS_NUMBER = /\d/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 && HAS_LETTER.test(password) && HAS_NUMBER.test(password)
  );
}

export function isValidName(name: string): boolean {
  return name.trim().length >= 2;
}
