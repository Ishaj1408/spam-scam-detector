import { AlertType } from "./AlertType";

export class InboxNotification {
  public constructor(
    public readonly id: number,
    public readonly userId: string,
    public readonly alertType: AlertType,
    public readonly relatedId: string,
    public readonly verdict: string,
    public readonly score: number,
    public readonly message: string,
    public readonly isRead: boolean,
    public readonly createdAt: string
  ) {}
}
