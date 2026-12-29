import fs from "fs";
import path from "path";
import { AppError } from "../errors/AppError";
import { CONFIGURABLE_RULES } from "../models/RuleCatalog";

export interface ScoreThresholds {
  safeMaxScore: number;
  suspiciousMaxScore: number;
  scamMinScore: number;
}

export interface RuleWeights {
  blacklistedSource: number;
  lookalikeDomain: number;
  shortenedUrl: number;
  urgencyLanguage: number;
  threatLanguage: number;
  riskyAttachment: number;
  lotteryLanguage: number;
  otpRequest: number;
  impersonation: number;
  ipBasedUrl: number;
  suspiciousTld: number;
  insecureHttp: number;
  excessiveSubdomains: number;
  suspiciousPaymentId: number;
  invalidPhone: number;
  reportedSource: number;
  reportBurst: number;
  unusualCountryCode: number;
  riskyPhonePattern: number;
}

export interface RuleConfig {
  thresholds: ScoreThresholds;
  weights: RuleWeights;
  keywords: {
    urgency: string[];
    threat: string[];
    lottery: string[];
    otp: string[];
    impersonation: string[];
  };
  knownBrands: string[];
  urlShorteners: string[];
  suspiciousTlds: string[];
  riskyExtensions: string[];
  paymentIdKeywords: string[];
  maxSubdomains: number;
  reportCountThreshold: number;
  reportBurstThreshold: number;
  reportWindowHours: number;
  reportDuplicateWindowHours: number;
  pendingReviewDays: number;
  maxAiScoreAdjustment: number;
  allowedCountryCodes: string[];
  premiumPhonePrefixes: string[];
  enabledRules: Record<string, boolean>;
}

export function loadRuleConfig(
  configPath = path.join(process.cwd(), "config", "detection-rules.json")
): RuleConfig {
  try {
    const fileContents = fs.readFileSync(configPath, "utf8");
    return withEnabledRules(validateRuleConfig(JSON.parse(fileContents) as RuleConfig));
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(`Could not load detection rules from ${configPath}.`, error);
  }
}

export function withEnabledRules(config: RuleConfig): RuleConfig {
  const enabledRules: Record<string, boolean> = {};
  for (const rule of CONFIGURABLE_RULES) {
    enabledRules[rule.id] = config.enabledRules?.[rule.id] !== false;
  }

  return { ...config, enabledRules };
}

export function validateRuleConfig(config: RuleConfig): RuleConfig {
  assertScore(config.thresholds?.safeMaxScore, "safeMaxScore");
  assertScore(config.thresholds?.suspiciousMaxScore, "suspiciousMaxScore");
  assertScore(config.thresholds?.scamMinScore, "scamMinScore");

  if (
    !(
      config.thresholds.safeMaxScore < config.thresholds.suspiciousMaxScore &&
      config.thresholds.suspiciousMaxScore < config.thresholds.scamMinScore
    )
  ) {
    throw new AppError("Detection thresholds must increase from SAFE to SCAM.");
  }

  const weightKeys: Array<keyof RuleWeights> = [
    "blacklistedSource",
    "lookalikeDomain",
    "shortenedUrl",
    "urgencyLanguage",
    "threatLanguage",
    "riskyAttachment",
    "lotteryLanguage",
    "otpRequest",
    "impersonation",
    "ipBasedUrl",
    "suspiciousTld",
    "insecureHttp",
    "excessiveSubdomains",
    "suspiciousPaymentId",
    "invalidPhone",
    "reportedSource",
    "reportBurst",
    "unusualCountryCode",
    "riskyPhonePattern",
  ];
  for (const weightKey of weightKeys) {
    assertScore(config.weights?.[weightKey], weightKey);
  }

  assertNonNegativeInteger(config.reportCountThreshold, "reportCountThreshold");
  assertNonNegativeInteger(config.reportBurstThreshold, "reportBurstThreshold");
  assertNonNegativeInteger(config.reportWindowHours, "reportWindowHours");
  assertNonNegativeInteger(
    config.reportDuplicateWindowHours,
    "reportDuplicateWindowHours"
  );
  assertNonNegativeInteger(config.pendingReviewDays, "pendingReviewDays");
  assertScore(config.maxAiScoreAdjustment, "maxAiScoreAdjustment");
  assertStringList(config.allowedCountryCodes, "allowedCountryCodes");
  assertStringList(config.premiumPhonePrefixes, "premiumPhonePrefixes");

  return config;
}

function assertScore(value: number | undefined, name: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new AppError(`Detection setting ${name} must be an integer from 0 to 100.`);
  }
}

function assertNonNegativeInteger(value: number | undefined, name: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new AppError(`Detection setting ${name} must be a non-negative integer.`);
  }
}

function assertStringList(value: string[] | undefined, name: string): void {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new AppError(`Detection setting ${name} must be a list of strings.`);
  }
}
