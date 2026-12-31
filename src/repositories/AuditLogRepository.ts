import { AuditLog } from "../models/AuditLog";

export interface AuditLogRepository {
  nextLogId(): string;
  save(entry: AuditLog): void;
  listAll(limit?: number): AuditLog[];
}
