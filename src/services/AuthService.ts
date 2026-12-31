import { AppConfig } from "../config/AppConfig";
import { AppError } from "../errors/AppError";
import { UserAccount, UserProfile } from "../models/UserAccount";
import { UserRole } from "../models/UserRole";
import { UserRepository } from "../repositories/UserRepository";
import { isValidEmail, isValidName, isValidPassword } from "../utils/AuthValidators";
import { PasswordHasher } from "../utils/PasswordHasher";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

const MAX_FAILED_LOGINS = 3;
const LOCKOUT_MINUTES = 5;

export class AuthService {
  public constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessions: SessionService,
    private readonly config: AppConfig,
    private readonly clock: () => Date = () => new Date(),
    private readonly audit?: AuditService
  ) {}

  public ensureDefaultAdmin(): void {
    if (this.users.countByRole(UserRole.Admin) > 0) {
      return;
    }

    this.assertValidAccountDetails(
      this.config.adminName,
      this.config.adminEmail,
      this.config.adminPassword
    );
    this.createAccount({
      id: "USR-1000",
      name: this.config.adminName,
      email: this.config.adminEmail,
      password: this.config.adminPassword,
      role: UserRole.Admin,
    });
  }

  public register(name: string, email: string, password: string): UserProfile {
    this.assertValidAccountDetails(name, email, password);
    if (this.users.findByEmail(email.trim().toLowerCase()).found) {
      throw new AppError("Email is already registered.");
    }

    const profile = this.createAccount({
      id: this.users.nextUserId(),
      name,
      email,
      password,
      role: UserRole.User,
    }).toProfile();
    this.audit?.record(AuditAction.Register, profile.id, "User registered", profile.id);
    return profile;
  }

  public login(email: string, password: string): UserProfile {
    const normalizedEmail = email.trim().toLowerCase();
    const lookup = this.users.findByEmail(normalizedEmail);
    if (!lookup.found) {
      this.audit?.record(
        AuditAction.LoginFailed,
        normalizedEmail,
        "Login failed",
        "SYSTEM"
      );
      throw new AppError("Invalid email or password.");
    }

    const user = this.resetExpiredLock(lookup.getValue());
    const passwordMatches = this.passwordHasher.verify(password, user.passwordHash);

    if (!passwordMatches) {
      if (!user.isLocked(this.clock())) {
        this.recordFailedLogin(user);
      }
      this.audit?.record(
        AuditAction.LoginFailed,
        user.id,
        user.isLocked(this.clock()) ? "Login failed: account locked" : "Login failed",
        user.id
      );
      throw new AppError("Invalid email or password.");
    }

    if (user.isLocked(this.clock())) {
      this.audit?.record(
        AuditAction.LoginFailed,
        user.id,
        "Login failed: account locked",
        user.id
      );
      throw new AppError("Account is locked for 5 minutes after 3 failed login attempts.");
    }

    const unlockedUser = this.withLoginSuccess(user);
    this.users.update(unlockedUser);
    const profile = unlockedUser.toProfile();
    this.audit?.record(AuditAction.Login, profile.id, "Login succeeded", profile.id);
    this.sessions.start(profile);
    return profile;
  }

  public logout(): void {
    if (this.sessions.isActive()) {
      const user = this.sessions.requireUser();
      this.audit?.record(AuditAction.Logout, user.id, "Logout", user.id);
    }
    this.sessions.end();
  }

  public updateProfileName(name: string): UserProfile {
    const currentUser = this.sessions.requireUser();
    if (!isValidName(name)) {
      throw new AppError("Name must be at least 2 characters.");
    }

    const account = this.users.findById(currentUser.id).getValue();
    const updatedAccount = new UserAccount(
      account.id,
      name.trim(),
      account.email,
      account.passwordHash,
      account.role,
      account.failedLoginCount,
      account.lockedUntil,
      account.createdAt
    );
    this.users.update(updatedAccount);
    const profile = updatedAccount.toProfile();
    this.sessions.refresh(profile);
    this.audit?.record(
      AuditAction.ProfileUpdate,
      profile.id,
      "Profile name updated",
      profile.id
    );
    return profile;
  }

  private createAccount(input: {
    id: string;
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }): UserAccount {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    this.assertValidAccountDetails(name, email, input.password);
    if (this.users.findByEmail(email).found) {
      throw new AppError("Email is already registered.");
    }

    const user = new UserAccount(
      input.id,
      name,
      email,
      this.passwordHasher.hash(input.password),
      input.role,
      0,
      "",
      this.clock().toISOString()
    );
    this.users.save(user);
    return user;
  }

  private assertValidAccountDetails(
    name: string,
    email: string,
    password: string
  ): void {
    if (!isValidName(name)) {
      throw new AppError("Name must be at least 2 characters.");
    }
    if (!isValidEmail(email)) {
      throw new AppError("Email must be valid.");
    }
    if (!isValidPassword(password)) {
      throw new AppError(
        "Password must be at least 8 characters and include letters and numbers."
      );
    }
  }

  private resetExpiredLock(user: UserAccount): UserAccount {
    if (user.lockedUntil.trim() === "" || user.isLocked(this.clock())) {
      return user;
    }

    const resetUser = new UserAccount(
      user.id,
      user.name,
      user.email,
      user.passwordHash,
      user.role,
      0,
      "",
      user.createdAt
    );
    this.users.update(resetUser);
    return resetUser;
  }

  private recordFailedLogin(user: UserAccount): void {
    const failedLoginCount = user.failedLoginCount + 1;
    const lockedUntil =
      failedLoginCount >= MAX_FAILED_LOGINS
        ? new Date(this.clock().getTime() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
        : "";

    this.users.update(
      new UserAccount(
        user.id,
        user.name,
        user.email,
        user.passwordHash,
        user.role,
        failedLoginCount,
        lockedUntil,
        user.createdAt
      )
    );
  }

  private withLoginSuccess(user: UserAccount): UserAccount {
    return new UserAccount(
      user.id,
      user.name,
      user.email,
      user.passwordHash,
      user.role,
      0,
      "",
      user.createdAt
    );
  }
}
