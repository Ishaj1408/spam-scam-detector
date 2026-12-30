import { AlertEvent } from "../models/AlertEvent";
import { AlertType } from "../models/AlertType";
import { InboxNotification } from "../models/InboxNotification";
import { NotificationRepository } from "./NotificationRepository";
import { SqliteDatabase } from "./SqliteDatabase";

interface NotificationRow {
  id: number;
  user_id: string;
  alert_type: string;
  related_id: string;
  verdict: string;
  score: number;
  message: string;
  is_read: number;
  created_at: string;
}

export class SqliteNotificationRepository implements NotificationRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public save(event: AlertEvent): void {
    this.database
      .getConnection()
      .prepare(
        `INSERT INTO notifications (
          user_id, alert_type, related_id, verdict, score, message, is_read, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(
        event.userId,
        event.alertType,
        event.relatedId,
        event.verdict,
        event.score,
        event.message,
        event.createdAt
      );
  }

  public listUnread(userId: string): InboxNotification[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM notifications
         WHERE user_id = ? AND is_read = 0
         ORDER BY id`
      )
      .all(userId) as NotificationRow[];

    return rows.map((row) => this.toNotification(row));
  }

  public markAllRead(userId: string): void {
    this.database
      .getConnection()
      .prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?")
      .run(userId);
  }

  public hasAlert(userId: string, alertType: string, relatedId: string): boolean {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT id FROM notifications
         WHERE user_id = ? AND alert_type = ? AND related_id = ?`
      )
      .get(userId, alertType, relatedId) as { id: number } | undefined;

    return row !== undefined;
  }

  private toNotification(row: NotificationRow): InboxNotification {
    return new InboxNotification(
      row.id,
      row.user_id,
      row.alert_type as AlertType,
      row.related_id,
      row.verdict,
      row.score,
      row.message,
      row.is_read === 1,
      row.created_at
    );
  }
}
