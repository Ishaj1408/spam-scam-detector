import fs from "fs";
import os from "os";
import path from "path";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { SourceType } from "../../src/models/SourceType";
import { AlertPublisher } from "../../src/notifications/AlertPublisher";
import { ConsoleAlertService } from "../../src/notifications/ConsoleAlertService";
import { FileAlertService } from "../../src/notifications/FileAlertService";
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
      notificationService
    );
    reportService = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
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
    expect(unread[0].score).toBe(88);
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
    expect(logContents).toContain("88");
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
  });
});
