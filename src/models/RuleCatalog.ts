import { RuleWeights } from "../detection/RuleConfig";

export interface ConfigurableRule {
  id: string;
  name: string;
  weightKey: keyof RuleWeights;
  keywordGroup: string;
}

export const CONFIGURABLE_RULES: ConfigurableRule[] = [
  { id: "blacklisted-source", name: "Blacklisted source", weightKey: "blacklistedSource", keywordGroup: "" },
  { id: "lookalike-domain", name: "Look-alike domain", weightKey: "lookalikeDomain", keywordGroup: "" },
  { id: "shortened-url", name: "Shortened URL", weightKey: "shortenedUrl", keywordGroup: "" },
  { id: "attachment-risk", name: "Risky attachment", weightKey: "riskyAttachment", keywordGroup: "" },
  { id: "invalid-phone", name: "Invalid phone number", weightKey: "invalidPhone", keywordGroup: "" },
  { id: "reported-source", name: "Reported source", weightKey: "reportedSource", keywordGroup: "" },
  { id: "report-burst", name: "Report burst", weightKey: "reportBurst", keywordGroup: "" },
  { id: "unusual-country-code", name: "Unusual country code", weightKey: "unusualCountryCode", keywordGroup: "" },
  { id: "risky-phone-pattern", name: "Risky phone pattern", weightKey: "riskyPhonePattern", keywordGroup: "" },
  { id: "payment-id-pattern", name: "Suspicious payment ID", weightKey: "suspiciousPaymentId", keywordGroup: "" },
  { id: "ip-based-url", name: "IP-based URL", weightKey: "ipBasedUrl", keywordGroup: "" },
  { id: "suspicious-tld", name: "Suspicious TLD", weightKey: "suspiciousTld", keywordGroup: "" },
  { id: "insecure-http", name: "Insecure HTTP URL", weightKey: "insecureHttp", keywordGroup: "" },
  { id: "excessive-subdomains", name: "Excessive subdomains", weightKey: "excessiveSubdomains", keywordGroup: "" },
  { id: "urgency-language", name: "Urgency language", weightKey: "urgencyLanguage", keywordGroup: "urgency" },
  { id: "threat-language", name: "Account threat wording", weightKey: "threatLanguage", keywordGroup: "threat" },
  { id: "lottery-language", name: "Lottery or prize language", weightKey: "lotteryLanguage", keywordGroup: "lottery" },
  { id: "otp-request", name: "OTP or PIN request", weightKey: "otpRequest", keywordGroup: "otp" },
  { id: "impersonation", name: "Bank or courier impersonation", weightKey: "impersonation", keywordGroup: "impersonation" },
];

export function findConfigurableRule(ruleId: string): ConfigurableRule | undefined {
  return CONFIGURABLE_RULES.find((rule) => rule.id === ruleId);
}
