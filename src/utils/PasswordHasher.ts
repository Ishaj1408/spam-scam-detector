import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

export class PasswordHasher {
  public hash(password: string): string {
    const salt = randomBytes(16).toString("hex");
    const hash = scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${hash}`;
  }

  public verify(password: string, storedHash: string): boolean {
    const [salt, hash] = storedHash.split(":");
    if (!salt || !hash) {
      return false;
    }

    const candidateHash = scryptSync(password, salt, 64);
    const storedHashBuffer = Buffer.from(hash, "hex");
    if (storedHashBuffer.length !== candidateHash.length) {
      return false;
    }

    return timingSafeEqual(storedHashBuffer, candidateHash);
  }
}
