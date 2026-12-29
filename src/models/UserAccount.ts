import { UserRole } from "./UserRole";

export class UserAccount {
  public constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly role: UserRole,
    public readonly failedLoginCount: number,
    public readonly lockedUntil: string,
    public readonly createdAt: string
  ) {}

  public isLocked(now: Date): boolean {
    if (this.lockedUntil.trim() === "") {
      return false;
    }

    return new Date(this.lockedUntil).getTime() > now.getTime();
  }

  public toProfile(): UserProfile {
    return new UserProfile(this.id, this.name, this.email, this.role);
  }
}

export class UserProfile {
  public constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly email: string,
    public readonly role: UserRole
  ) {}
}
