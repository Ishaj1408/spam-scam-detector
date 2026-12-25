import { AlertEvent } from "../models/AlertEvent";
import { IAlertService } from "./IAlertService";

export class AlertPublisher {
  public constructor(private readonly observers: IAlertService[]) {}

  public publish(event: AlertEvent): void {
    for (const observer of this.observers) {
      observer.notify(event);
    }
  }
}
