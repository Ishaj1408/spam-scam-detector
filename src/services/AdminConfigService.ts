import { AiProviderName } from "../config/AppConfig";
import { RuntimeSettings } from "../config/RuntimeSettings";
import { AppError } from "../errors/AppError";
import { AiRuntimeSettings, RuleSummary } from "../models/AdminSettings";
import { CONFIGURABLE_RULES, findConfigurableRule } from "../models/RuleCatalog";
import { UserRole } from "../models/UserRole";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

const KEYWORD_GROUPS = ["urgency", "threat", "lottery", "otp", "impersonation"] as const;
type KeywordGroup = (typeof KEYWORD_GROUPS)[number];

export class AdminConfigService {
  public constructor(
    private readonly runtime: RuntimeSettings,
    private readonly sessions: SessionService,
    private readonly audit?: AuditService
  ) {}

  public listRules(): RuleSummary[] {
    this.assertAdmin();
    return CONFIGURABLE_RULES.map(
      (rule) =>
        new RuleSummary(
          rule.id,
          rule.name,
          this.runtime.ruleConfig.enabledRules[rule.id] !== false,
          this.runtime.ruleConfig.weights[rule.weightKey]
        )
    );
  }

  public setRuleEnabled(ruleId: string, enabled: boolean): RuleSummary {
    this.assertAdmin();
    const rule = this.requireRule(ruleId);
    this.runtime.ruleConfig.enabledRules[rule.id] = enabled;
    this.runtime.saveRuleConfig();
    this.audit?.record(
      AuditAction.ConfigChange,
      rule.id,
      enabled ? "Rule enabled" : "Rule disabled"
    );
    return this.summaryFor(rule.id);
  }

  public setRuleWeight(ruleId: string, weight: number): RuleSummary {
    this.assertAdmin();
    const rule = this.requireRule(ruleId);
    this.assertWeight(weight);
    this.runtime.ruleConfig.weights[rule.weightKey] = weight;
    this.runtime.saveRuleConfig();
    this.audit?.record(AuditAction.ConfigChange, rule.id, `Weight set to ${weight}`);
    return this.summaryFor(rule.id);
  }

  public thresholds(): { safeMaxScore: number; suspiciousMaxScore: number; scamMinScore: number } {
    this.assertAdmin();
    return { ...this.runtime.ruleConfig.thresholds };
  }

  public setThresholds(
    safeMaxScore: number,
    suspiciousMaxScore: number,
    scamMinScore: number
  ): void {
    this.assertAdmin();
    this.assertThresholds(safeMaxScore, suspiciousMaxScore, scamMinScore);
    this.runtime.ruleConfig.thresholds.safeMaxScore = safeMaxScore;
    this.runtime.ruleConfig.thresholds.suspiciousMaxScore = suspiciousMaxScore;
    this.runtime.ruleConfig.thresholds.scamMinScore = scamMinScore;
    this.runtime.saveRuleConfig();
    this.audit?.record(
      AuditAction.ConfigChange,
      "thresholds",
      `${safeMaxScore}/${suspiciousMaxScore}/${scamMinScore}`
    );
  }

  public keywords(group: string): string[] {
    this.assertAdmin();
    return [...this.runtime.ruleConfig.keywords[this.requireKeywordGroup(group)]];
  }

  public setKeywords(group: string, keywords: string[]): void {
    this.assertAdmin();
    const keywordGroup = this.requireKeywordGroup(group);
    const cleaned = keywords.map((keyword) => keyword.trim().toLowerCase()).filter((keyword) => keyword !== "");
    if (cleaned.length === 0) {
      throw new AppError("At least one keyword is required.");
    }

    this.runtime.ruleConfig.keywords[keywordGroup] = cleaned;
    this.runtime.saveRuleConfig();
    this.audit?.record(AuditAction.ConfigChange, keywordGroup, "Keyword list updated");
  }

  public aiSettings(): AiRuntimeSettings {
    this.assertAdmin();
    return new AiRuntimeSettings(
      this.runtime.ai.provider,
      this.runtime.ai.geminiModel,
      this.runtime.ai.groqModel,
      this.runtime.ai.timeoutMs
    );
  }

  public setAiSettings(
    provider: string,
    model: string,
    timeoutMs: number
  ): AiRuntimeSettings {
    this.assertAdmin();
    const parsedProvider = this.requireProvider(provider);
    if (model.trim() === "") {
      throw new AppError("AI model name is required.");
    }
    if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
      throw new AppError("AI timeout must be a positive integer.");
    }

    this.runtime.ai.provider = parsedProvider;
    if (parsedProvider === "groq") {
      this.runtime.ai.groqModel = model.trim();
    } else {
      this.runtime.ai.geminiModel = model.trim();
    }
    this.runtime.ai.timeoutMs = timeoutMs;
    this.runtime.saveAiSettings();
    this.audit?.record(
      AuditAction.ConfigChange,
      parsedProvider,
      `AI provider set to ${parsedProvider}`
    );
    return this.aiSettings();
  }

  private summaryFor(ruleId: string): RuleSummary {
    const summary = this.listRules().find((rule) => rule.id === ruleId);
    if (!summary) {
      throw new AppError(`Rule ${ruleId} was not found.`);
    }
    return summary;
  }

  private requireRule(ruleId: string) {
    const rule = findConfigurableRule(ruleId.trim().toLowerCase());
    if (!rule) {
      throw new AppError(`Rule ${ruleId} was not found.`);
    }
    return rule;
  }

  private requireKeywordGroup(group: string): KeywordGroup {
    const normalized = group.trim().toLowerCase();
    if (KEYWORD_GROUPS.includes(normalized as KeywordGroup)) {
      return normalized as KeywordGroup;
    }
    throw new AppError("Keyword group must be urgency, threat, lottery, otp, or impersonation.");
  }

  private requireProvider(provider: string): AiProviderName {
    const normalized = provider.trim().toLowerCase();
    if (normalized === "gemini" || normalized === "groq") {
      return normalized;
    }
    throw new AppError("AI provider must be gemini or groq.");
  }

  private assertWeight(weight: number): void {
    if (!Number.isInteger(weight) || weight < 0 || weight > 100) {
      throw new AppError("Rule weight must be an integer from 0 to 100.");
    }
  }

  private assertThresholds(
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

  private assertAdmin(): void {
    const user = this.sessions.requireUser();
    if (user.role !== UserRole.Admin) {
      throw new AppError("Only an admin can change detection settings.");
    }
  }
}
