import { AppError } from "../../src/errors/AppError";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { EmailCheckRequest } from "../../src/models/EmailCheckRequest";
import { ListKind } from "../../src/models/ListKind";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { EmailCheckService } from "../../src/services/EmailCheckService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("EmailCheckService", () => {
  let context: AuthTestContext;
  let emailCheckService: EmailCheckService;

  beforeEach(() => {
    context = new AuthTestContext();
    emailCheckService = new EmailCheckService(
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

  it("scores the sample phishing email as spam or scam", () => {
    const result = emailCheckService.check(
      new EmailCheckRequest(
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access.",
        []
      )
    );

    expect(result.score).toBe(98);
    expect(result.verdict).toBe(Verdict.Scam);
    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual([
      "Look-alike domain",
      "Shortened URL detected",
      "Insecure HTTP URL",
      "Urgency language",
      "Account threat wording",
    ]);
  });

  it("extracts links from the subject and body", () => {
    const links = emailCheckService.extractLinks(
      new EmailCheckRequest(
        "alerts@example.com",
        "See http://bit.ly/subject",
        "Open https://example.com/reset",
        []
      )
    );

    expect(links).toEqual(["http://bit.ly/subject", "https://example.com/reset"]);
  });

  it("rejects an invalid sender address", () => {
    expect(() =>
      emailCheckService.check(
        new EmailCheckRequest("not-an-email", "Hello", "Please review.", [])
      )
    ).toThrow(AppError);
  });

  it("rejects an empty body", () => {
    expect(() =>
      emailCheckService.check(
        new EmailCheckRequest("alerts@example.com", "Hello", "   ", [])
      )
    ).toThrow("Email body is required.");
  });

  it("flags a risky attachment on an otherwise ordinary email", () => {
    const result = emailCheckService.check(
      new EmailCheckRequest(
        "files@example.com",
        "Invoice",
        "Please find the invoice attached.",
        ["invoice.exe"]
      )
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Risky attachment"
    );
  });

  it("flags a blacklisted sender", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Email,
      "scam@bad.example",
      "Reported phishing sender"
    );

    const result = emailCheckService.check(
      new EmailCheckRequest(
        "scam@bad.example",
        "Hello",
        "Please review this note.",
        []
      )
    );

    expect(result.triggeredRules[0].ruleName).toBe("Blacklisted source");
    expect(result.verdict).toBe(Verdict.Spam);
  });

  it("flags a blacklisted URL in the email body", () => {
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Url,
      "http://evil.example/login",
      "Reported phishing link"
    );

    const result = emailCheckService.check(
      new EmailCheckRequest(
        "alerts@example.com",
        "Please review",
        "Open http://evil.example/login to continue.",
        []
      )
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted source"
    );
    expect(result.score).toBeGreaterThanOrEqual(70);
  });

  it("requires a login before scoring mail", () => {
    context.authService.logout();

    expect(() =>
      emailCheckService.check(
        new EmailCheckRequest(
          "alerts@example.com",
          "Hello",
          "Please review this note.",
          []
        )
      )
    ).toThrow("Your session has expired. Please log in again.");
  });
});
