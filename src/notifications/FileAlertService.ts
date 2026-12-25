import fs from "fs";
import path from "path";
import { AppError } from "../errors/AppError";
import { AlertEvent } from "../models/AlertEvent";
import { IAlertService } from "./IAlertService";

export class FileAlertService implements IAlertService {
  public constructor(private readonly logPath: string) {}

  public notify(event: AlertEvent): void {
    try {
      fs.mkdirSync(path.dirname(this.logPath), { recursive: true });
      const line = [
        event.createdAt,
        event.alertType,
        event.relatedId,
        event.verdict,
        String(event.score),
      ].join(" | ");
      fs.appendFileSync(this.logPath, `${line}\n`, "utf8");
    } catch (error) {
      throw new AppError(`Could not write the notification log at ${this.logPath}.`, error);
    }
  }
}
