import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { ListKind } from "../../src/models/ListKind";
import { PhoneCheckRequest } from "../../src/models/PhoneCheckRequest";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { PhoneCheckService } from "../../src/services/PhoneCheckService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("PhoneCheckService", () => {
  let context: AuthTestContext;
  let phoneCheckService: PhoneCheckService;

  beforeEach(() => {
    context = new AuthTestContext();
    phoneCheckService = new PhoneCheckService(
      new DetectionService(
        loadRuleConfig(),
        context.sourceLists,
        context.reportCounts,
        context.sessions
      ),
      context.sessions
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
  });

  afterEach(() => {
    context.close();
  });

  it("returns SAFE for an ordinary valid number", () => {
    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 98765 43210")
    );

    expect(result.score).toBe(0);
    expect(result.verdict).toBe(Verdict.Safe);
  });

  it("rejects an invalid number format", () => {
    expect(() => phoneCheckService.check(new PhoneCheckRequest("12345"))).toThrow(
      "Number must contain 10 to 15 digits"
    );
  });

  it("treats a whitelisted number as SAFE", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Phone,
      "+91 90000 00000",
      "Trusted contact"
    );

    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 90000 00000")
    );

    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.summary).toContain("whitelisted");
  });

  it("flags a blacklisted number", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 90000 00000")
    );

    expect(result.triggeredRules[0].ruleName).toBe("Blacklisted number");
    expect(result.verdict).toBe(Verdict.Spam);
  });

  it("adds report-count points when many users reported the number", () => {
    for (let index = 1; index <= 14; index += 1) {
      context.reportCounts.saveReport(
        SourceType.Phone,
        "+91 90000 00000",
        `USR-${index}`,
        "2026-12-22T00:00:00.000Z"
      );
    }

    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 90000 00000")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining(["Reported by 14 users"])
    );
    expect(result.score).toBeGreaterThanOrEqual(50);
  });

  it("flags an unusual country code", () => {
    const result = phoneCheckService.check(
      new PhoneCheckRequest("+999 12345 67890")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Unusual country code"
    );
  });

  it("flags a repeated-digit phone pattern", () => {
    const result = phoneCheckService.check(
      new PhoneCheckRequest("9999999999")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Risky phone pattern"
    );
  });

  it("flags repeated national digits that include a country code", () => {
    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 99999 99999")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Risky phone pattern"
    );
  });

  it("matches a blacklisted number written with or without plus and spacing", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    const spacedResult = phoneCheckService.check(
      new PhoneCheckRequest("+91 90000 00000")
    );
    const compactResult = phoneCheckService.check(
      new PhoneCheckRequest("919000000000")
    );

    expect(spacedResult.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted number"
    );
    expect(compactResult.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted number"
    );
  });

  it("counts reports for both phone forms", () => {
    for (let index = 1; index <= 4; index += 1) {
      context.reportCounts.saveReport(
        SourceType.Phone,
        "+91 90000 00000",
        `USR-${index}`,
        "2026-12-22T00:00:00.000Z"
      );
    }

    const result = phoneCheckService.check(
      new PhoneCheckRequest("91-90000-00000")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining(["Reported by 4 users"])
    );
  });

  it("treats 91 without a plus as country code 91", () => {
    const result = phoneCheckService.check(
      new PhoneCheckRequest("91 98765 43210")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).not.toContain(
      "Unusual country code"
    );
    expect(result.verdict).toBe(Verdict.Safe);
  });

  it("flags a report burst only for recent reports from many users", () => {
    const now = new Date();
    const recentIso = now.toISOString();
    const oldIso = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();

    for (let index = 1; index <= 6; index += 1) {
      context.reportCounts.saveReport(
        SourceType.Phone,
        "+91 91111 11111",
        `USR-OLD-${index}`,
        oldIso
      );
    }

    const oldResult = phoneCheckService.check(
      new PhoneCheckRequest("+91 91111 11111")
    );
    expect(oldResult.triggeredRules.map((rule) => rule.ruleName)).not.toContain(
      "Repeated reports in a short time"
    );

    for (let index = 1; index <= 6; index += 1) {
      context.reportCounts.saveReport(
        SourceType.Phone,
        "+91 92222 22222",
        `USR-NEW-${index}`,
        recentIso
      );
    }

    const recentResult = phoneCheckService.check(
      new PhoneCheckRequest("+91 92222 22222")
    );
    expect(recentResult.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Repeated reports in a short time"
    );
  });

  it("does not treat repeated reports from the same user as a burst", () => {
    const recentIso = new Date().toISOString();
    for (let index = 1; index <= 6; index += 1) {
      context.reportCounts.saveReport(
        SourceType.Phone,
        "+91 93333 33333",
        "USR-SAME",
        recentIso
      );
    }

    const result = phoneCheckService.check(
      new PhoneCheckRequest("+91 93333 33333")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).not.toContain(
      "Repeated reports in a short time"
    );
  });

  it("requires a login before scoring a number", () => {
    context.authService.logout();

    expect(() =>
      phoneCheckService.check(new PhoneCheckRequest("+91 98765 43210"))
    ).toThrow("Your session has expired. Please log in again.");
  });
});
