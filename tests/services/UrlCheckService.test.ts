import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { ListKind } from "../../src/models/ListKind";
import { SourceType } from "../../src/models/SourceType";
import { UrlCheckRequest } from "../../src/models/UrlCheckRequest";
import { Verdict } from "../../src/models/Verdict";
import { DetectionService } from "../../src/services/DetectionService";
import { UrlCheckService } from "../../src/services/UrlCheckService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("UrlCheckService", () => {
  let context: AuthTestContext;
  let urlCheckService: UrlCheckService;

  beforeEach(() => {
    context = new AuthTestContext();
    urlCheckService = new UrlCheckService(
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

  it("returns SAFE for an ordinary HTTPS URL", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("https://example.com/about")
    );

    expect(result.score).toBe(0);
    expect(result.verdict).toBe(Verdict.Safe);
  });

  it("rejects an invalid URL structure", () => {
    expect(() => urlCheckService.check(new UrlCheckRequest("not-a-url"))).toThrow(
      "URL must start with http:// or https://"
    );
  });

  it("treats a whitelisted URL as SAFE", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Url,
      "https://paypal.com/receipt",
      "Trusted receipt page"
    );

    const result = urlCheckService.check(
      new UrlCheckRequest("https://paypal.com/receipt")
    );

    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.summary).toContain("whitelisted");
  });

  it("treats a URL as SAFE when its domain is whitelisted", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Domain,
      "paypal.com",
      "Trusted brand"
    );

    const result = urlCheckService.check(
      new UrlCheckRequest("https://paypal.com/login")
    );

    expect(result.verdict).toBe(Verdict.Safe);
    expect(result.summary).toContain("whitelisted");
  });

  it("flags a blacklisted URL", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Url,
      "https://scam.example/login",
      "Reported phishing page"
    );

    const result = urlCheckService.check(
      new UrlCheckRequest("https://scam.example/login")
    );

    expect(result.triggeredRules[0].ruleName).toBe("Blacklisted URL");
    expect(result.verdict).toBe(Verdict.Spam);
  });

  it("flags a look-alike HTTP URL with a suspicious TLD", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("http://paypa1-secure.xyz/login")
    );

    expect(result.score).toBe(60);
    expect(result.verdict).toBe(Verdict.Suspicious);
    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining([
        "Look-alike domain",
        "Suspicious TLD",
        "Insecure HTTP URL",
      ])
    );
  });

  it("flags a shortened URL", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("https://bit.ly/x9Kd")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Shortened URL detected"
    );
  });

  it("flags an IP-based HTTP URL", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("http://192.0.2.10/login")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toEqual(
      expect.arrayContaining(["IP-based URL", "Insecure HTTP URL"])
    );
  });

  it("flags a URL with excessive subdomains", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("https://a.b.c.d.example.com/login")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Excessive subdomains"
    );
  });

  it("flags a look-alike host whose registrable domain is not the brand", () => {
    const result = urlCheckService.check(
      new UrlCheckRequest("https://paypal.com.evil.xyz/login")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Look-alike domain"
    );
  });

  it("flags a URL whose parent domain is blacklisted", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Domain,
      "scam.example",
      "Reported phishing domain"
    );

    const result = urlCheckService.check(
      new UrlCheckRequest("https://login.scam.example/path")
    );

    expect(result.triggeredRules.map((rule) => rule.ruleName)).toContain(
      "Blacklisted URL"
    );
    expect(result.verdict).toBe(Verdict.Spam);
  });

  it("rejects a URL that hides the real host behind userinfo", () => {
    expect(() =>
      urlCheckService.check(
        new UrlCheckRequest("https://paypal.com@evil.xyz/login")
      )
    ).toThrow(
      "URL must start with http:// or https:// and include a valid domain or IP address."
    );
  });

  it("requires a login before scoring a URL", () => {
    context.authService.logout();

    expect(() =>
      urlCheckService.check(new UrlCheckRequest("https://example.com/about"))
    ).toThrow("Your session has expired. Please log in again.");
  });
});
