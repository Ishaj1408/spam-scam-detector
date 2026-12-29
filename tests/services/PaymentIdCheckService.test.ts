import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { ListKind } from "../../src/models/ListKind";
import { PaymentIdCheckRequest } from "../../src/models/PaymentIdCheckRequest";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { PaymentIdCheckService } from "../../src/services/PaymentIdCheckService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("PaymentIdCheckService", () => {
  let context: AuthTestContext;
  let paymentIdCheckService: PaymentIdCheckService;

  beforeEach(() => {
    context = new AuthTestContext();
    paymentIdCheckService = new PaymentIdCheckService(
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

  it("returns SAFE for an ordinary payment ID", () => {
    const result = paymentIdCheckService.check(
      new PaymentIdCheckRequest("meenakshi@okaxis")
    );

    expect(result.score).toBe(0);
    expect(result.verdict).toBe(Verdict.Safe);
  });

  it("rejects an invalid payment ID format", () => {
    expect(() =>
      paymentIdCheckService.check(new PaymentIdCheckRequest("not-a-payment-id"))
    ).toThrow("Payment ID must look like name@bank");
  });

  it("rejects a local part that starts or ends with a dot", () => {
    expect(() =>
      paymentIdCheckService.check(new PaymentIdCheckRequest(".name@okaxis"))
    ).toThrow("Payment ID must look like name@bank");
    expect(() =>
      paymentIdCheckService.check(new PaymentIdCheckRequest("name.@okaxis"))
    ).toThrow("Payment ID must look like name@bank");
  });

  it("rejects a handle that contains a hyphen", () => {
    expect(() =>
      paymentIdCheckService.check(new PaymentIdCheckRequest("name@upi-pay"))
    ).toThrow("Payment ID must look like name@bank");
  });

  it("treats a whitelisted payment ID as SAFE", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.PaymentId,
      "payroll@okhdfc",
      "Trusted payroll ID"
    );

    const result = paymentIdCheckService.check(
      new PaymentIdCheckRequest("payroll@okhdfc")
    );

    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.summary).toContain("whitelisted");
  });

  it("flags a blacklisted payment ID", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.PaymentId,
      "refund.support@upi",
      "Reported scam payment ID"
    );

    const result = paymentIdCheckService.check(
      new PaymentIdCheckRequest("refund.support@upi")
    );

    expect(result.triggeredRules[0].ruleName).toBe("Blacklisted payment ID");
    expect(result.verdict).toBe(Verdict.Scam);
  });

  it("adds report-count points when many users reported the payment ID", () => {
    for (let index = 1; index <= 14; index += 1) {
      context.reportCounts.saveReport(
        SourceType.PaymentId,
        "collect.now@upi",
        `USR-${index}`,
        "2026-12-22T00:00:00.000Z"
      );
    }

    const result = paymentIdCheckService.check(
      new PaymentIdCheckRequest("collect.now@upi")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining(["Reported by 14 users"])
    );
    expect(result.score).toBeGreaterThanOrEqual(50);
  });

  it("flags a suspicious payment ID naming pattern", () => {
    const result = paymentIdCheckService.check(
      new PaymentIdCheckRequest("refund.support@upi")
    );

    expect(result.score).toBe(25);
    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Suspicious payment ID pattern"
    );
  });

  it("flags a report burst only for recent reports from many users", () => {
    const now = new Date();
    const recentIso = now.toISOString();
    const oldIso = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString();

    for (let index = 1; index <= 6; index += 1) {
      context.reportCounts.saveReport(
        SourceType.PaymentId,
        "old.burst@upi",
        `USR-OLD-${index}`,
        oldIso
      );
    }

    const oldResult = paymentIdCheckService.check(
      new PaymentIdCheckRequest("old.burst@upi")
    );
    expect(oldResult.triggeredRules.map((rule) => rule.ruleName)).not.toContain(
      "Repeated reports in a short time"
    );

    for (let index = 1; index <= 6; index += 1) {
      context.reportCounts.saveReport(
        SourceType.PaymentId,
        "new.burst@upi",
        `USR-NEW-${index}`,
        recentIso
      );
    }

    const recentResult = paymentIdCheckService.check(
      new PaymentIdCheckRequest("new.burst@upi")
    );
    expect(recentResult.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Repeated reports in a short time"
    );
  });

  it("requires a login before scoring a payment ID", () => {
    context.authService.logout();

    expect(() =>
      paymentIdCheckService.check(new PaymentIdCheckRequest("meenakshi@okaxis"))
    ).toThrow("Your session has expired. Please log in again.");
  });
});
