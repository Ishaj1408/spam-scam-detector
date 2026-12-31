import { AiServiceFactory } from "../ai/AiServiceFactory";
import { IAIService } from "../ai/IAIService";
import { RuleConfig, withEnabledRules } from "../detection/RuleConfig";
import { AiRuntimeSettings } from "../models/AdminSettings";
import { AdminSettingsRepository } from "../repositories/AdminSettingsRepository";
import { parseStoredAiSettings, parseStoredRuleConfig } from "./AdminSettingsValidator";
import { AppConfig } from "./AppConfig";

const RULE_CONFIG_KEY = "rule_config";
const AI_SETTINGS_KEY = "ai_settings";

export class RuntimeSettings {
  public readonly ai: AiRuntimeSettings;

  public constructor(
    public readonly ruleConfig: RuleConfig,
    appConfig: AppConfig,
    private readonly store: AdminSettingsRepository,
    private readonly aiFactory: AiServiceFactory = new AiServiceFactory()
  ) {
    this.appConfig = appConfig;
    this.ai = new AiRuntimeSettings(
      appConfig.aiProvider,
      appConfig.geminiModel,
      appConfig.groqModel,
      appConfig.aiTimeoutMs
    );
  }

  private readonly appConfig: AppConfig;

  public load(): void {
    this.loadRuleConfig();
    this.loadAiSettings();
  }

  public saveRuleConfig(): void {
    this.store.save(RULE_CONFIG_KEY, JSON.stringify(this.ruleConfig));
  }

  public saveAiSettings(): void {
    this.store.save(AI_SETTINGS_KEY, JSON.stringify(this.ai));
  }

  public currentAiService(): IAIService {
    return this.aiFactory.create(this.appConfigWithRuntimeAi());
  }

  private loadRuleConfig(): void {
    const stored = this.store.get(RULE_CONFIG_KEY);
    if (stored === "") {
      this.saveRuleConfig();
      return;
    }

    try {
      this.applyRuleConfig(withEnabledRules(parseStoredRuleConfig(stored)));
    } catch {
      this.saveRuleConfig();
    }
  }

  private loadAiSettings(): void {
    const stored = this.store.get(AI_SETTINGS_KEY);
    if (stored === "") {
      this.saveAiSettings();
      return;
    }

    try {
      const parsed = parseStoredAiSettings(stored);
      this.ai.provider = parsed.provider;
      this.ai.geminiModel = parsed.geminiModel;
      this.ai.groqModel = parsed.groqModel;
      this.ai.timeoutMs = parsed.timeoutMs;
    } catch {
      this.saveAiSettings();
    }
  }

  private applyRuleConfig(stored: RuleConfig): void {
    Object.assign(this.ruleConfig.thresholds, stored.thresholds);
    Object.assign(this.ruleConfig.weights, stored.weights);
    this.ruleConfig.keywords.urgency = [...stored.keywords.urgency];
    this.ruleConfig.keywords.threat = [...stored.keywords.threat];
    this.ruleConfig.keywords.lottery = [...stored.keywords.lottery];
    this.ruleConfig.keywords.otp = [...stored.keywords.otp];
    this.ruleConfig.keywords.impersonation = [...stored.keywords.impersonation];
    this.ruleConfig.enabledRules = { ...stored.enabledRules };
    this.ruleConfig.maxAiScoreAdjustment = stored.maxAiScoreAdjustment;
  }

  private appConfigWithRuntimeAi(): AppConfig {
    return AppConfig.load({
      DATABASE_PATH: this.appConfig.databasePath,
      SESSION_TIMEOUT_MINUTES: String(this.appConfig.sessionTimeoutMinutes),
      AI_PROVIDER: this.ai.provider,
      GEMINI_API_KEY: this.appConfig.geminiApiKey,
      GROQ_API_KEY: this.appConfig.groqApiKey,
      GEMINI_MODEL: this.ai.geminiModel,
      GROQ_MODEL: this.ai.groqModel,
      AI_TIMEOUT_MS: String(this.ai.timeoutMs),
      NOTIFICATION_LOG_PATH: this.appConfig.notificationLogPath,
      ADMIN_NAME: this.appConfig.adminName,
      ADMIN_EMAIL: this.appConfig.adminEmail,
      ADMIN_PASSWORD: this.appConfig.adminPassword,
    });
  }
}
