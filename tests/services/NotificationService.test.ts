import fs from "fs";
import os from "os";
import path from "path";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AlertEvent } from "../../src/models/AlertEvent";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { ReportStatus } from "../../src/models/ReportStatus";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { AlertPublisher } from "../../src/notifications/AlertPublisher";
import { ConsoleAlertService } from "../../src/notifications/ConsoleAlertService";
import { FileAlertService } from "../../src/notifications/FileAlertService";
import { IAlertService } from "../../src/notifications/IAlertService";
import { DetectionService } from "../../src/services/DetectionService";
import { NotificationService } from "../../src/services/NotificationService";
import { ReportService } from "../../src/services/ReportService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("NotificationService", () => {
  let context: AuthTestContext;
  let notificationService: NotificationService;
  let detectionService: DetectionService;
  let reportService: ReportService;
  let logPath: string;

  beforeEach(() => {
    context = new AuthTestContext();
    logPath = path.join(os.tmpdir(), `spam-scam-alerts-${Date.now()}.log`);
    notificationService = new NotificationService(
      new AlertPublisher([
        new ConsoleAlertService(context.notifications),
        new FileAlertService(logPath),
      ]),
      context.notifications,
      context.users,
      context.scamReports,
      context.sessions,
      loadRuleConfig().pendingReviewDays,
      () => context.now
    );
    detectionService = new DetectionService(
      loadRuleConfig(),
      context.sourceLists,
      context.reportCounts,
      context.sessions,
      notificationService
    );
    reportService = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      loadRuleConfig().reportDuplicateWindowHours,
      () => context.now,
      notificationService,
      loadRuleConfig().reportCountThreshold
    );
  });

  afterEach(() => {
    context.close();
    if (fs.existsSync(logPath)) {
      fs.unlinkSync(logPath);
    }
  });

  it("stores a high-risk inbox alert for the user who ran the check", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    const unread = context.notifications.listUnread("USR-1001");
    expect(unread).toHaveLength(1);
    expect(unread[0].alertType).toBe("HIGH_RISK");
    expect(unread[0].score).toBe(98);
  });

  it("does not store an alert for a SAFE check", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    detectionService.detect(
      new CheckInput(InputType.Message, "", "", "Are we still meeting tomorrow?")
    );

    expect(context.notifications.listUnread("USR-1001")).toEqual([]);
  });

  it("notifies the reporter when a report is confirmed", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    context.authService.logout();
    context.authService.login("admin@spamscam.local", "Admin1234");

    reportService.confirm(report.id);

    const unread = context.notifications.listUnread("USR-1001");
    expect(unread.map((item) => item.alertType)).toContain("REPORT_STATUS");
    expect(unread.map((item) => item.alertType)).not.toContain("BLACKLIST_UPDATE");
    expect(
      context.notifications.listUnread("USR-1000").map((item) => item.alertType)
    ).toContain("BLACKLIST_UPDATE");
    expect(
      context.notifications
        .listUnread("USR-1000")
        .map((item) => item.message)
        .join(" ")
    ).not.toContain("90000");
  });

  it("writes only metadata to the notification log", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    const logContents = fs.readFileSync(logPath, "utf8");
    expect(logContents).toContain("HIGH_RISK");
    expect(logContents).toContain("CHECK");
    expect(logContents).toContain("98");
    expect(logContents).not.toContain("paypa1-secure.com");
    expect(logContents).not.toContain("verify now");
  });

  it("reminds reviewers about reports pending for more than two days", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    context.authService.logout();
    context.now = new Date("2026-12-25T00:00:00.000Z");
    context.authService.login("admin@spamscam.local", "Admin1234");

    notificationService.raisePendingReminders();

    expect(
      context.notifications.listUnread("USR-1000").map((item) => item.alertType)
    ).toContain("PENDING_REVIEW");
  });

  it("alerts reviewers when a source passes the report-count threshold", () => {
    for (let index = 1; index <= 4; index += 1) {
      context.authService.register(
        `Reporter ${index}`,
        `reporter${index}@test.com`,
        "Password1"
      );
      context.authService.login(`reporter${index}@test.com`, "Password1");
      reportService.submit(
        new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
      );
      context.authService.logout();
    }

    expect(
      context.notifications.listUnread("USR-1000").map((item) => item.alertType)
    ).toContain("REPORT_THRESHOLD");
    expect(
      context.notifications
        .listUnread("USR-1000")
        .map((item) => item.message)
        .join(" ")
    ).not.toContain("90000");
  });

  it("returns the check result when notification delivery fails", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    const failingDetection = new DetectionService(
      loadRuleConfig(),
      context.sourceLists,
      context.reportCounts,
      context.sessions,
      new NotificationService(
        new AlertPublisher([new FailingAlertService()]),
        context.notifications,
        context.users,
        context.scamReports,
        context.sessions,
        loadRuleConfig().pendingReviewDays,
        () => context.now
      )
    );

    const result = failingDetection.detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    expect(result.verdict).toBe(Verdict.Scam);
  });

  it("keeps a confirmed report when notification delivery fails", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    const failingReports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      loadRuleConfig().reportDuplicateWindowHours,
      () => context.now,
      new NotificationService(
        new AlertPublisher([new FailingAlertService()]),
        context.notifications,
        context.users,
        context.scamReports,
        context.sessions,
        loadRuleConfig().pendingReviewDays,
        () => context.now
      ),
      loadRuleConfig().reportCountThreshold
    );

    const confirmed = failingReports.confirm(report.id);

    expect(confirmed.status).toBe(ReportStatus.Confirmed);
    expect(context.scamReports.findById(report.id).getValue().status).toBe(
      ReportStatus.Confirmed
    );
  });

  it("reminds reviewers about at most 100 overdue pending reports", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    for (let index = 1; index <= 101; index += 1) {
      reportService.submit(
        new ReportRequest(
          SourceType.Phone,
          `90000${String(index).padStart(5, "0")}`,
          "Asked for OTP"
        )
      );
    }
    context.now = new Date("2026-12-25T00:00:00.000Z");
    context.authService.login("admin@spamscam.local", "Admin1234");

    notificationService.raisePendingReminders();

    expect(
      context.notifications
        .listUnread("USR-1000")
        .filter((item) => item.alertType === "PENDING_REVIEW")
    ).toHaveLength(100);
  });
});

class FailingAlertService implements IAlertService {
  public notify(_event: AlertEvent): void {
    throw new Error("Could not write the notification log.");
  }
}
