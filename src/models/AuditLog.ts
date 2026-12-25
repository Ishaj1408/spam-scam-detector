import { AuditAction } from "./AuditAction";

export class AuditLog {
  public constructor(
    public readonly id: string,
    public readonly actorId: string,
    public readonly action: AuditAction,
    public readonly relatedId: string,
    public readonly detail: string,
    public readonly createdAt: string
  ) {}
}
