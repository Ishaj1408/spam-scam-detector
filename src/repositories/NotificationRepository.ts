import { AlertEvent } from "../models/AlertEvent";
import { InboxNotification } from "../models/InboxNotification";

export interface NotificationRepository {
  save(event: AlertEvent): void;
  listUnread(userId: string): InboxNotification[];
  markAllRead(userId: string): void;
  hasAlert(userId: string, alertType: string, relatedId: string): boolean;
}
