import { AiProviderName } from "./AppConfig";
import {
  RuleConfig,
  RuleWeights,
  validateRuleConfig,
  withEnabledRules,
} from "../detection/RuleConfig";
import { AppError } from "../errors/AppError";
import { AiRuntimeSettings } from "../models/AdminSettings";

const KEYWORD_GROUPS = ["urgency", "threat", "lottery", "otp", "impersonation"] as const;
const WEIGHT_KEYS: Array<keyof RuleWeights> = [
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

export function parseStoredRuleConfig(stored: string): RuleConfig {
  const parsed = parseJsonObject(stored, "Stored rule settings are not valid JSON.");
  if (
    !isRecord(parsed.thresholds) ||
    !isRecord(parsed.weights) ||
    !isRecord(parsed.keywords)
  ) {
    throw new AppError("Stored rule settings are missing thresholds, weights, or keywords.");
  }

  assertThresholds(
    asNumber(parsed.thresholds.safeMaxScore),
    asNumber(parsed.thresholds.suspiciousMaxScore),
    asNumber(parsed.thresholds.scamMinScore)
  );

  for (const weightKey of WEIGHT_KEYS) {
    if (!(weightKey in parsed.weights)) {
      throw new AppError("Stored rule settings are missing thresholds, weights, or keywords.");
    }
    assertWeight(asNumber(parsed.weights[weightKey]));
  }

  for (const group of KEYWORD_GROUPS) {
    assertKeywordList(parsed.keywords[group]);
  }

  if (!Number.isInteger(asNumber(parsed.maxAiScoreAdjustment))) {
    throw new AppError("Stored rule settings are missing thresholds, weights, or keywords.");
  }

  return withEnabledRules(validateRuleConfig(parsed as unknown as RuleConfig));
}

export function parseStoredAiSettings(stored: string): AiRuntimeSettings {
  const parsed = parseJsonObject(stored, "Stored AI settings are not valid JSON.");
  const provider = requireProvider(String(parsed.provider ?? ""));
  const geminiModel = String(parsed.geminiModel ?? "").trim();
  const groqModel = String(parsed.groqModel ?? "").trim();
  const timeoutMs = asNumber(parsed.timeoutMs);

  if (geminiModel === "" || groqModel === "") {
    throw new AppError("AI model name is required.");
  }
  assertTimeout(timeoutMs);

  return new AiRuntimeSettings(provider, geminiModel, groqModel, timeoutMs);
}

export function requireProvider(provider: string): AiProviderName {
  const normalized = provider.trim().toLowerCase();
  if (normalized === "gemini" || normalized === "groq") {
    return normalized;
  }
  throw new AppError("AI provider must be gemini or groq.");
}

export function assertWeight(weight: number): void {
  if (!Number.isInteger(weight) || weight < 0 || weight > 100) {
    throw new AppError("Rule weight must be an integer from 0 to 100.");
  }
}

export function assertThresholds(
  safeMaxScore: number,
  suspiciousMaxScore: number,
  scamMinScore: number
): void {
  const values = [safeMaxScore, suspiciousMaxScore, scamMinScore];
  if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 100)) {
    throw new AppError("Thresholds must be integers from 0 to 100.");
  }
  if (!(safeMaxScore < suspiciousMaxScore && suspiciousMaxScore < scamMinScore)) {
    throw new AppError("Thresholds must increase from safe to suspicious to spam.");
  }
}

export function assertTimeout(timeoutMs: number): void {
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    throw new AppError("AI timeout must be a positive integer.");
  }
}

export function assertModelName(model: string): void {
  if (model.trim() === "") {
    throw new AppError("AI model name is required.");
  }
}

function parseJsonObject(stored: string, message: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(stored) as unknown;
    if (!isRecord(parsed)) {
      throw new AppError(message);
    }
    return parsed;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(message, error);
  }
}

function assertKeywordList(value: unknown): void {
  if (!Array.isArray(value) || value.length === 0) {
    throw new AppError("Stored rule settings are missing thresholds, weights, or keywords.");
  }
  if (value.some((keyword) => typeof keyword !== "string" || keyword.trim() === "")) {
    throw new AppError("Stored rule settings are missing thresholds, weights, or keywords.");
  }
}

function asNumber(value: unknown): number {
  return typeof value === "number" ? value : Number.NaN;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
