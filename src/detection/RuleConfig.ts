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
    return withEnabledRules(JSON.parse(fileContents) as RuleConfig);
  } catch (error) {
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
