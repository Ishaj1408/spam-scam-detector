import { AppError } from "../errors/AppError";
import { AuditAction } from "../models/AuditAction";
import { AuditLog } from "../models/AuditLog";
import { UserRole } from "../models/UserRole";
import { AuditLogRepository } from "../repositories/AuditLogRepository";
import { SessionService } from "./SessionService";

const RECENT_AUDIT_LIMIT = 100;

export class AuditService {
  public constructor(
    private readonly logs: AuditLogRepository,
    private readonly sessions: SessionService,
    private readonly clock: () => Date = () => new Date()
  ) {}

  public record(
    action: AuditAction,
    relatedId: string,
    detail: string,
    actorId = ""
  ): void {
    const resolvedActorId =
      actorId !== ""
        ? actorId
        : this.sessions.isActive()
          ? this.sessions.requireUser().id
          : "SYSTEM";

    this.logs.save(
      new AuditLog(
        this.logs.nextLogId(),
        resolvedActorId,
        action,
        relatedId,
        detail,
        this.clock().toISOString()
      )
    );
  }

  public listAll(): AuditLog[] {
    const user = this.sessions.requireUser();
    if (user.role !== UserRole.Admin) {
      throw new AppError("Only an admin can view audit logs.");
    }

    return this.logs.listAll(RECENT_AUDIT_LIMIT);
  }
}
