import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { ReportRequest } from "../../src/models/ReportRequest";
import { ReportStatus } from "../../src/models/ReportStatus";
import { SourceMatchStatus } from "../../src/models/SourceMatchStatus";
import { SourceType } from "../../src/models/SourceType";
import { UserRole } from "../../src/models/UserRole";
import { PhoneCheckRequest } from "../../src/models/PhoneCheckRequest";
import { DetectionService } from "../../src/services/DetectionService";
import { PhoneCheckService } from "../../src/services/PhoneCheckService";
import { ReportService } from "../../src/services/ReportService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("ReportService", () => {
  let context: AuthTestContext;
  let reportService: ReportService;

  beforeEach(() => {
    context = new AuthTestContext();
    reportService = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      loadRuleConfig().reportDuplicateWindowHours,
      () => context.now
    );
  });

  afterEach(() => {
    context.close();
  });

  function loginReporter(): void {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
  }

  it("stores a valid report as PENDING", () => {
    loginReporter();

    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );

    expect(report.id).toBe("RPT-1001");
    expect(report.status).toBe(ReportStatus.Pending);
    expect(reportService.listOwnReports()).toHaveLength(1);
  });

  it("rejects a report value that does not match the type", () => {
    loginReporter();

    expect(() =>
      reportService.submit(new ReportRequest(SourceType.Phone, "12345", "Too short"))
    ).toThrow("Report value does not match the selected type.");
  });

  it("rejects a duplicate report from the same user inside the time window", () => {
    loginReporter();
    reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );

    expect(() =>
      reportService.submit(
        new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked again")
      )
    ).toThrow("You already reported this source recently.");
  });

  it("lets an analyst confirm a report and blacklist the source", () => {
    loginReporter();
    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    context.authService.logout();
    context.authService.register("Analyst", "analyst@test.com", "Password1");
    context.authService.logout();
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole("USR-1002", UserRole.Analyst);
    context.authService.logout();
    context.authService.login("analyst@test.com", "Password1");

    const confirmed = reportService.confirm(report.id);

    expect(confirmed.status).toBe(ReportStatus.Confirmed);
    expect(
      context.sourceLists.checkSource(SourceType.Phone, "+91 90000 00000")
    ).toBe(SourceMatchStatus.Blacklisted);
  });

  it("lets an analyst reject a report without blacklisting the source", () => {
    loginReporter();
    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );
    context.authService.logout();
    context.authService.login("admin@spamscam.local", "Admin1234");

    const rejected = reportService.reject(report.id);

    expect(rejected.status).toBe(ReportStatus.Rejected);
    expect(
      context.sourceLists.checkSource(SourceType.Phone, "+91 90000 00000")
    ).toBe(SourceMatchStatus.Unknown);
  });

  it("prevents a normal user from reviewing reports", () => {
    loginReporter();
    const report = reportService.submit(
      new ReportRequest(SourceType.Phone, "+91 90000 00000", "Asked for OTP")
    );

    expect(() => reportService.confirm(report.id)).toThrow(
      "Only an admin or analyst can review reports."
    );
  });

  it("counts submitted reports during a later number check", () => {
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

    const phoneCheckService = new PhoneCheckService(
      new DetectionService(
        loadRuleConfig(),
        context.sourceLists,
        context.reportCounts
      )
    );
    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 90000 00000")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Reported by 4 users"
    );
  });
});
