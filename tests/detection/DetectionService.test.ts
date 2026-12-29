import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { ListKind } from "../../src/models/ListKind";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("DetectionService", () => {
  let context: AuthTestContext;
  let detectionService: DetectionService;

  beforeEach(() => {
    context = new AuthTestContext();
    detectionService = new DetectionService(
      loadRuleConfig(),
      context.sourceLists,
      context.reportCounts,
      context.sessions
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
  });

  afterEach(() => {
    context.close();
  });

  it("scores the sample phishing email as spam or scam", () => {
    const result = detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.verdict).toBe(Verdict.Scam);
    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining([
        "Look-alike domain",
        "Shortened URL detected",
        "Urgency language",
        "Account threat wording",
      ])
    );
    expect(
      result.triggeredRules.find((rule) => rule.ruleName === "Look-alike domain")
        ?.detail
    ).toBe("paypa1 vs paypal");
  });

  it("returns SAFE for ordinary content with no triggered rules", () => {
    const result = detectionService.detect(
      new CheckInput(
        InputType.Message,
        "",
        "",
        "Hi, are we still meeting tomorrow at 10?"
      )
    );

    expect(result.score).toBe(0);
    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.triggeredRules).toEqual([]);
  });

  it("treats a whitelisted source as SAFE", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Domain,
      "paypal.com",
      "Trusted brand"
    );

    const result = detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypal.com",
        "Your receipt",
        "Thanks for your payment."
      )
    );

    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.summary).toContain("whitelisted");
  });

  it("adds blacklist points for a known scam number", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    const result = detectionService.detect(
      new CheckInput(InputType.Phone, "", "", "", [], "+91 90000 00000")
    );

    expect(result.triggeredRules[0].ruleName).toBe("Blacklisted number");
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.verdict).toBe(Verdict.Spam);
  });

  it("flags a suspicious payment ID handle", () => {
    const result = detectionService.detect(
      new CheckInput(
        InputType.PaymentId,
        "",
        "",
        "",
        [],
        "",
        "",
        "refund.support@upi"
      )
    );

    expect(result.triggeredRules[0].ruleName).toBe("Suspicious payment ID pattern");
    expect(result.verdict).toBe(Verdict.Safe);
  });

  it("does not let a domain whitelist override a blacklisted address", () => {
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Email,
      "support@paypal.com",
      "Compromised sender"
    );
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Domain,
      "paypal.com",
      "Trusted brand"
    );

    const result = detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypal.com",
        "Your receipt",
        "Thanks for your payment."
      )
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted source"
    );
    expect(result.verdict).not.toBe(Verdict.Safe);
  });

  it("requires a login before scoring", () => {
    context.authService.logout();

    expect(() =>
      detectionService.detect(
        new CheckInput(InputType.Message, "", "", "Hello")
      )
    ).toThrow("Your session has expired. Please log in again.");
  });
});
