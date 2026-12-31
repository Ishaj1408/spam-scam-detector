import { AuditService } from "../services/AuditService";

export class AuditScreens {
  public constructor(private readonly audit: AuditService) {}

  public showLogs(): void {
    console.log("--- Audit Logs ---");
    const logs = this.audit.listAll();
    if (logs.length === 0) {
      console.log("No audit logs found.");
      return;
    }

    console.log("Showing the 100 most recent audit logs.");

    for (const log of logs) {
      console.log(
        `${log.id} | ${log.createdAt} | ${log.actorId} | ${log.action} | ${log.relatedId} | ${log.detail}`
      );
    }
  }
}
