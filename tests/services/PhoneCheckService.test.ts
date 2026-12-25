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
        context.reportCounts
      )
    );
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
    expect(result.verdict).toBe(Verdict.SpamScam);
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
});
