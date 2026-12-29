import fs from "fs";
import os from "os";
import path from "path";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { RuleHit } from "../../src/models/RuleHit";
import { ScamCategory } from "../../src/models/ScamCategory";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { AiCheckAnalysis } from "../../src/models/AiCheckAnalysis";
import { AnalyticsService } from "../../src/services/AnalyticsService";
import { CheckHistoryService } from "../../src/services/CheckHistoryService";
import { ReportService } from "../../src/services/ReportService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("AnalyticsService", () => {
  let context: AuthTestContext;
  let history: CheckHistoryService;
  let analytics: AnalyticsService;
  let exportDirectory: string;

  beforeEach(() => {
    context = new AuthTestContext();
    exportDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "analytics-"));
    history = new CheckHistoryService(
      context.detectionChecks,
      context.sessions,
      () => context.now
    );
    analytics = new AnalyticsService(
      context.detectionChecks,
      context.reportAnalytics,
      context.sessions,
      undefined,
      exportDirectory,
      () => context.now
    );
  });

  afterEach(() => {
    context.close();
    fs.rmSync(exportDirectory, { recursive: true, force: true });
  });

  it("stores a check without the message body and lists it in the owner's history", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    history.record(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Account suspended",
        "Secret body that must not be stored"
      ),
      spamResult(),
      phishingAnalysis()
    );

    const ownChecks = history.listOwnChecks();
    expect(ownChecks).toHaveLength(1);
    expect(ownChecks[0].id).toBe("CHK-1001");
    expect(ownChecks[0].sourceValue).toBe("support@paypa1-secure.com");
    expect(ownChecks[0].domain).toBe("paypa1-secure.com");
    expect(JSON.stringify(ownChecks[0])).not.toContain("Secret body");
  });

  it("counts verdicts, categories, and triggered rules for analysts", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    history.record(
      new CheckInput(InputType.Email, "support@paypa1-secure.com", "Hi", "Body"),
      spamResult(),
      phishingAnalysis()
    );
    context.authService.login("admin@spamscam.local", "Admin1234");

    expect(analytics.verdictCounts(analytics.emptyFilters())[0]).toEqual(
      expect.objectContaining({ label: Verdict.Scam, count: 1 })
    );
    expect(analytics.categoryDistribution(analytics.emptyFilters())[0].label).toBe(
      ScamCategory.Phishing
    );
    expect(analytics.topTriggeredRules(analytics.emptyFilters())[0].label).toBe(
      "Look-alike domain"
    );
  });

  it("lists most reported numbers and unblacklisted domains", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    const reports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      loadRuleConfig().reportDuplicateWindowHours,
      () => context.now
    );
    reports.submit(new ReportRequest(SourceType.Phone, "9000000000", "OTP scam"));
    reports.submit(
      new ReportRequest(SourceType.Url, "http://paypa1-secure.xyz/login", "Fake login")
    );
    context.authService.login("admin@spamscam.local", "Admin1234");

    expect(analytics.mostReportedSources().map((row) => row.label)).toEqual(
      expect.arrayContaining(["PHONE 9000000000", "DOMAIN paypa1-secure.xyz"])
    );
    expect(analytics.blacklistCandidates()[0].label).toBe("paypa1-secure.xyz");
  });

  it("exports verdict counts to CSV", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    const filePath = analytics.exportReport("verdict-counts", [
      { label: "SAFE", count: 2, detail: "" },
    ]);

    expect(fs.readFileSync(filePath, "utf8")).toContain("SAFE,2,");
  });

  it("blocks a normal user from viewing analytics", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => analytics.verdictCounts(analytics.emptyFilters())).toThrow(AppError);
  });

  it("caps history and filtered checks at 100 rows", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");
    for (let index = 0; index < 101; index += 1) {
      history.record(
        new CheckInput(InputType.Email, "support@paypa1-secure.com", "Hi", "Body"),
        spamResult(),
        phishingAnalysis()
      );
    }

    expect(history.listOwnChecks()).toHaveLength(100);

    context.authService.login("admin@spamscam.local", "Admin1234");
    expect(analytics.filterChecks(analytics.emptyFilters())).toHaveLength(100);
  });
});

function spamResult(): DetectionResult {
  return new DetectionResult(
    98,
    Verdict.Scam,
    [new RuleHit("lookalike", "Look-alike domain", 30, "paypa1 vs paypal")],
    "scam"
  );
}

function phishingAnalysis(): AiCheckAnalysis {
  return new AiCheckAnalysis(
    "Look-alike domain",
    ScamCategory.Phishing,
    "Delete and report.",
    98,
    0,
    98,
    Verdict.Scam,
    "",
    true,
    "fallback"
  );
}
