import { DetectorFactory } from "../../src/detection/DetectorFactory";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AttachmentRiskRule } from "../../src/detection/rules/AttachmentRiskRule";
import { InvalidPhoneRule } from "../../src/detection/rules/InvalidPhoneRule";
import { LookalikeDomainRule } from "../../src/detection/rules/LookalikeDomainRule";
import { ShortenedUrlRule } from "../../src/detection/rules/ShortenedUrlRule";
import { SuspiciousKeywordRule } from "../../src/detection/rules/SuspiciousKeywordRule";
import { InsecureHttpRule } from "../../src/detection/rules/UrlRiskRules";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { SourceMatchStatus } from "../../src/models/SourceMatchStatus";
import { SourceType } from "../../src/models/SourceType";

describe("Detection rules", () => {
  const config = loadRuleConfig();

  it("flags a look-alike sender domain", () => {
    const result = new LookalikeDomainRule(config).evaluate(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Hello",
        "Please review."
      )
    );

    expect(result.found).toBe(true);
    expect(result.getValue().detail).toBe("paypa1 vs paypal");
  });

  it("flags brand look-alikes that are not the exact brand domain", () => {
    const rule = new LookalikeDomainRule(config);

    expect(
      rule.evaluate(
        new CheckInput(InputType.Email, "alerts@paypal-secure.com", "Hi", "Body")
      ).found
    ).toBe(true);
    expect(
      rule.evaluate(
        new CheckInput(InputType.Email, "alerts@paypal.com.evil.xyz", "Hi", "Body")
      ).found
    ).toBe(true);
    expect(
      rule.evaluate(
        new CheckInput(InputType.Email, "support@paypal.com", "Hi", "Body")
      ).found
    ).toBe(false);
  });

  it("does not fuzzy-match short brand names", () => {
    const rule = new LookalikeDomainRule(config);

    expect(
      rule.evaluate(
        new CheckInput(InputType.Email, "alerts@sbj-secure.com", "Hi", "Body")
      ).found
    ).toBe(false);
    expect(
      rule.evaluate(
        new CheckInput(InputType.Email, "alerts@sbi-secure.com", "Hi", "Body")
      ).found
    ).toBe(true);
  });

  it("does not treat ordinary words as OTP or bank keywords", () => {
    const otpRule = new SuspiciousKeywordRule(
      "otp-request",
      "OTP or PIN request",
      config.keywords.otp,
      config.weights.otpRequest,
      [InputType.Email, InputType.Message]
    );
    const bankRule = new SuspiciousKeywordRule(
      "impersonation",
      "Bank or courier impersonation",
      config.keywords.impersonation,
      config.weights.impersonation,
      [InputType.Email, InputType.Message]
    );

    expect(
      otpRule.evaluate(
        new CheckInput(InputType.Message, "", "", "Your shipping is on the way.")
      ).found
    ).toBe(false);
    expect(
      bankRule.evaluate(
        new CheckInput(InputType.Message, "", "", "Thanks for banking with us.")
      ).found
    ).toBe(false);
  });

  it("flags a shortened URL in the email subject", () => {
    const result = new ShortenedUrlRule(config).evaluate(
      new CheckInput(
        InputType.Email,
        "alerts@example.com",
        "Open http://bit.ly/x9Kd",
        "Please review this note."
      )
    );

    expect(result.found).toBe(true);
    expect(result.getValue().ruleName).toBe("Shortened URL detected");
  });

  it("flags a shortened URL in the email body", () => {
    const result = new ShortenedUrlRule(config).evaluate(
      new CheckInput(
        InputType.Email,
        "alerts@example.com",
        "Update",
        "Open http://bit.ly/x9Kd now."
      )
    );

    expect(result.found).toBe(true);
    expect(result.getValue().ruleName).toBe("Shortened URL detected");
  });

  it("runs URL risk rules on links extracted from email", () => {
    const result = new InsecureHttpRule(config).evaluate(
      new CheckInput(
        InputType.Email,
        "alerts@example.com",
        "Update",
        "Open http://bit.ly/x9Kd now."
      )
    );

    expect(result.found).toBe(true);
    expect(result.getValue().ruleName).toBe("Insecure HTTP URL");
  });

  it("flags urgency language", () => {
    const rule = new SuspiciousKeywordRule(
      "urgency-language",
      "Urgency language",
      config.keywords.urgency,
      config.weights.urgencyLanguage,
      [InputType.Email, InputType.Message]
    );

    const result = rule.evaluate(
      new CheckInput(InputType.Message, "", "", "Please verify now.")
    );

    expect(result.found).toBe(true);
    expect(result.getValue().points).toBe(config.weights.urgencyLanguage);
  });

  it("flags a risky attachment name", () => {
    const result = new AttachmentRiskRule(config).evaluate(
      new CheckInput(
        InputType.Email,
        "files@example.com",
        "Invoice",
        "See attached.",
        ["invoice.exe"]
      )
    );

    expect(result.found).toBe(true);
    expect(result.getValue().detail).toBe("invoice.exe");
  });

  it("flags a phone number with an invalid length", () => {
    const result = new InvalidPhoneRule(config).evaluate(
      new CheckInput(InputType.Phone, "", "", "", [], "12345")
    );

    expect(result.found).toBe(true);
    expect(result.getValue().ruleName).toBe("Invalid phone length");
  });

  it("creates only the rules that apply to the input type", () => {
    const factory = new DetectorFactory(
      config,
      {
        checkSource: (_sourceType: SourceType, _value: string) =>
          SourceMatchStatus.Unknown,
      },
      {
        countReports: () => 0,
        countRecentReports: () => 0,
      }
    );

    const emailRuleIds = factory.createRules(InputType.Email).map((rule) => rule.id);
    const messageRuleIds = factory
      .createRules(InputType.Message)
      .map((rule) => rule.id);
    const phoneRuleIds = factory.createRules(InputType.Phone).map((rule) => rule.id);
    const urlRuleIds = factory.createRules(InputType.Url).map((rule) => rule.id);
    const paymentRuleIds = factory
      .createRules(InputType.PaymentId)
      .map((rule) => rule.id);

    expect(emailRuleIds).toEqual(
      expect.arrayContaining([
        "lookalike-domain",
        "attachment-risk",
        "urgency-language",
        "ip-based-url",
        "suspicious-tld",
        "insecure-http",
        "excessive-subdomains",
        "lottery-language",
        "otp-request",
        "impersonation",
      ])
    );
    expect(messageRuleIds).toEqual(
      expect.arrayContaining([
        "lottery-language",
        "otp-request",
        "impersonation",
        "shortened-url",
        "lookalike-domain",
        "blacklisted-source",
        "insecure-http",
      ])
    );
    expect(phoneRuleIds).toEqual(
      expect.arrayContaining([
        "blacklisted-source",
        "invalid-phone",
        "reported-source",
        "unusual-country-code",
        "risky-phone-pattern",
      ])
    );
    expect(phoneRuleIds).not.toContain("lookalike-domain");
    expect(urlRuleIds).toEqual(
      expect.arrayContaining([
        "blacklisted-source",
        "lookalike-domain",
        "shortened-url",
        "ip-based-url",
        "suspicious-tld",
        "insecure-http",
        "excessive-subdomains",
      ])
    );
    expect(urlRuleIds).not.toContain("otp-request");
    expect(paymentRuleIds).toEqual(
      expect.arrayContaining([
        "blacklisted-source",
        "reported-source",
        "report-burst",
        "payment-id-pattern",
      ])
    );
    expect(paymentRuleIds).not.toContain("lookalike-domain");
  });
});
