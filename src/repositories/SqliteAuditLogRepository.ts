import { AppError } from "../errors/AppError";
import { AuditAction } from "../models/AuditAction";
import { AuditLog } from "../models/AuditLog";
import { AuditLogRepository } from "./AuditLogRepository";
import { SqliteDatabase } from "./SqliteDatabase";

interface AuditLogRow {
  id: string;
  actor_id: string;
  action: string;
  related_id: string;
  detail: string;
  created_at: string;
}

export class SqliteAuditLogRepository implements AuditLogRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public nextLogId(): string {
    const connection = this.database.getConnection();
    const nextId = connection.transaction(() => {
      const counter = connection
        .prepare("SELECT next_value FROM id_counters WHERE name = 'audit_log'")
        .get() as { next_value: number };
      connection
        .prepare("UPDATE id_counters SET next_value = ? WHERE name = 'audit_log'")
        .run(counter.next_value + 1);
      return counter.next_value;
    })();

    return `AUD-${nextId}`;
  }

  public save(entry: AuditLog): void {
    try {
      this.database
        .getConnection()
        .prepare(
          `INSERT INTO audit_logs (id, actor_id, action, related_id, detail, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          entry.id,
          entry.actorId,
          entry.action,
          entry.relatedId,
          entry.detail,
          entry.createdAt
        );
    } catch (error) {
      throw new AppError(`Could not save audit log ${entry.id}.`, error);
    }
  }

  public listAll(limit = 100): AuditLog[] {
    const rows = this.database
      .getConnection()
      .prepare(
        "SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT ?"
      )
      .all(limit) as AuditLogRow[];

    return rows.map(
      (row) =>
        new AuditLog(
          row.id,
          row.actor_id,
          row.action as AuditAction,
          row.related_id,
          row.detail,
          row.created_at
        )
    );
  }
}
