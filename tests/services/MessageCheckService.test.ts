import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { ListKind } from "../../src/models/ListKind";
import { MessageCheckRequest } from "../../src/models/MessageCheckRequest";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { MessageCheckService } from "../../src/services/MessageCheckService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("MessageCheckService", () => {
  let context: AuthTestContext;
  let messageCheckService: MessageCheckService;

  beforeEach(() => {
    context = new AuthTestContext();
    messageCheckService = new MessageCheckService(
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

  it("scores a lottery and OTP message as spam or scam", () => {
    const result = messageCheckService.check(
      new MessageCheckRequest(
        "You have won a lottery prize. Send your OTP immediately."
      )
    );

    expect(result.score).toBe(70);
    expect(result.verdict).toBe(Verdict.Spam);
    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual([
      "Urgency language",
      "Lottery or prize language",
      "OTP or PIN request",
    ]);
  });

  it("returns SAFE for an ordinary message", () => {
    const result = messageCheckService.check(
      new MessageCheckRequest("Hi, are we still meeting tomorrow at 10?")
    );

    expect(result.score).toBe(0);
    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.triggeredRules).toEqual([]);
  });

  it("extracts links and phone numbers from the message", () => {
    const request = new MessageCheckRequest(
      "Call +91 90000 00000 or open http://bit.ly/x9Kd"
    );

    expect(messageCheckService.extractLinks(request)).toEqual(["http://bit.ly/x9Kd"]);
    expect(messageCheckService.extractNumbers(request)).toEqual(["+91 90000 00000"]);
  });

  it("extracts a scheme-less SMS host", () => {
    const request = new MessageCheckRequest("Open bit.ly/x9Kd to claim it.");

    expect(messageCheckService.extractLinks(request)).toEqual(["bit.ly/x9Kd"]);
  });

  it("strips trailing punctuation from extracted URLs", () => {
    const request = new MessageCheckRequest(
      "Open http://bit.ly/x9Kd, then http://example.com/reset."
    );

    expect(messageCheckService.extractLinks(request)).toEqual([
      "http://bit.ly/x9Kd",
      "http://example.com/reset",
    ]);
  });

  it("rejects an empty message", () => {
    expect(() => messageCheckService.check(new MessageCheckRequest("   "))).toThrow(
      "Message text is required."
    );
  });

  it("flags a shortened look-alike link inside the message", () => {
    const result = messageCheckService.check(
      new MessageCheckRequest(
        "Verify your account at http://paypa1-secure.xyz/login"
      )
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining(["Look-alike domain", "Suspicious TLD", "Insecure HTTP URL"])
    );
  });

  it("flags a blacklisted phone number found in the message", () => {
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    const result = messageCheckService.check(
      new MessageCheckRequest("Please call +91 90000 00000 to claim your reward.")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted source"
    );
    expect(result.verdict).toBe(Verdict.Scam);
  });

  it("matches a blacklisted phone written with different plus signs and spacing", () => {
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    const result = messageCheckService.check(
      new MessageCheckRequest("Please call 91-90000-00000 to claim your reward.")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted source"
    );
  });

  it("flags a scheme-less shortened link inside the message", () => {
    const result = messageCheckService.check(
      new MessageCheckRequest("Claim your reward at bit.ly/x9Kd now.")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Shortened URL detected"
    );
  });

  it("requires a login before scoring a message", () => {
    context.authService.logout();

    expect(() =>
      messageCheckService.check(
        new MessageCheckRequest("Hi, are we still meeting tomorrow at 10?")
      )
    ).toThrow("Your session has expired. Please log in again.");
  });
});
