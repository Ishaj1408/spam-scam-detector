import { AlertEvent } from "../models/AlertEvent";
import { NotificationRepository } from "../repositories/NotificationRepository";
import { IAlertService } from "./IAlertService";

export class ConsoleAlertService implements IAlertService {
  public constructor(private readonly notifications: NotificationRepository) {}

  public notify(event: AlertEvent): void {
    this.notifications.save(event);
  }
}
