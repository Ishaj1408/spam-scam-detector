import { AppError } from "../errors/AppError";
import { UserProfile } from "../models/UserAccount";

export class SessionService {
  private currentUser: UserProfile | undefined;
  private lastActivityAt: Date | undefined;

  public constructor(
    private readonly timeoutMinutes: number,
    private readonly clock: () => Date = () => new Date()
  ) {}

  public start(user: UserProfile): void {
    this.currentUser = user;
    this.lastActivityAt = this.clock();
  }

  public end(): void {
    this.currentUser = undefined;
    this.lastActivityAt = undefined;
  }

  public isActive(): boolean {
    if (!this.currentUser || !this.lastActivityAt) {
      return false;
    }

    if (this.hasTimedOut()) {
      this.end();
      return false;
    }

    return true;
  }

  public requireUser(): UserProfile {
    if (!this.isActive() || !this.currentUser) {
      throw new AppError("Your session has expired. Please log in again.");
    }

    this.lastActivityAt = this.clock();
    return this.currentUser;
  }

  public refresh(user: UserProfile): void {
    this.requireUser();
    this.currentUser = user;
  }

  private hasTimedOut(): boolean {
    if (!this.lastActivityAt) {
      return true;
    }

    const elapsedMs = this.clock().getTime() - this.lastActivityAt.getTime();
    return elapsedMs > this.timeoutMinutes * 60 * 1000;
  }
}
