import { AlertEvent } from "../models/AlertEvent";

export interface IAlertService {
  notify(event: AlertEvent): void;
}
