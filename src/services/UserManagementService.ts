import { AppError } from "../errors/AppError";
import { UserAccount, UserProfile } from "../models/UserAccount";
import { UserRole } from "../models/UserRole";
import { UserRepository } from "../repositories/UserRepository";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

export class UserManagementService {
  public constructor(
    private readonly users: UserRepository,
    private readonly sessions: SessionService,
    private readonly audit?: AuditService
  ) {}

  public listUsers(): UserProfile[] {
    this.requireAdmin();
    return this.users.listAll().map((user) => user.toProfile());
  }

  public changeRole(userId: string, role: UserRole): UserProfile {
    this.requireAdmin();
    const lookup = this.users.findById(userId);
    if (!lookup.found) {
      throw new AppError(`User ${userId} was not found.`);
    }

    const user = lookup.getValue();
    if (user.role === UserRole.Admin && role !== UserRole.Admin) {
      if (this.users.countByRole(UserRole.Admin) <= 1) {
        throw new AppError("The last admin account cannot be demoted.");
      }
    }

    const updatedUser = new UserAccount(
      user.id,
      user.name,
      user.email,
      user.passwordHash,
      role,
      user.failedLoginCount,
      user.lockedUntil,
      user.createdAt
    );
    this.users.update(updatedUser);
    this.audit?.record(
      AuditAction.RoleChange,
      updatedUser.id,
      `Role changed to ${role}`
    );
    return updatedUser.toProfile();
  }

  private requireAdmin(): UserProfile {
    const sessionUser = this.sessions.requireUser();
    const lookup = this.users.findById(sessionUser.id);
    if (!lookup.found || lookup.getValue().role !== UserRole.Admin) {
      throw new AppError("Only an admin can manage user accounts.");
    }

    const currentUser = lookup.getValue().toProfile();
    this.sessions.refresh(currentUser);
    return currentUser;
  }
}
