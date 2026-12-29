import { AlertEvent } from "../models/AlertEvent";
import { IAlertService } from "./IAlertService";

export class AlertPublisher {
  public constructor(private readonly observers: IAlertService[]) {}

  public publish(event: AlertEvent): void {
    for (const observer of this.observers) {
      try {
        observer.notify(event);
      } catch {
        // Notification delivery is best-effort and must not hide a completed check or review.
      }
    }
  }
}
