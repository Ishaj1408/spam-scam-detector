import fs from "fs";
import path from "path";
import { AppError } from "../errors/AppError";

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
}

export function loadRuleConfig(
  configPath = path.join(process.cwd(), "config", "detection-rules.json")
): RuleConfig {
  try {
    const fileContents = fs.readFileSync(configPath, "utf8");
    return validateRuleConfig(JSON.parse(fileContents) as RuleConfig);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(`Could not load detection rules from ${configPath}.`, error);
  }
}

function validateRuleConfig(config: RuleConfig): RuleConfig {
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
  ];
  for (const weightKey of weightKeys) {
    assertScore(config.weights?.[weightKey], weightKey);
  }

  return config;
}

function assertScore(value: number | undefined, name: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
    throw new AppError(`Detection setting ${name} must be an integer from 0 to 100.`);
  }
}
