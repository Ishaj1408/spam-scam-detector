import dotenv from "dotenv";
import path from "path";
import { AppError } from "../errors/AppError";

export type AiProviderName = "gemini" | "groq";

export class AppConfig {
  public readonly databasePath: string;
  public readonly sessionTimeoutMinutes: number;
  public readonly aiProvider: AiProviderName;
  public readonly geminiApiKey: string;
  public readonly groqApiKey: string;
  public readonly geminiModel: string;
  public readonly groqModel: string;
  public readonly aiTimeoutMs: number;
  public readonly notificationLogPath: string;
  public readonly adminName: string;
  public readonly adminEmail: string;
  public readonly adminPassword: string;

  private constructor(values: {
    databasePath: string;
    sessionTimeoutMinutes: number;
    aiProvider: AiProviderName;
    geminiApiKey: string;
    groqApiKey: string;
    geminiModel: string;
    groqModel: string;
    aiTimeoutMs: number;
    notificationLogPath: string;
    adminName: string;
    adminEmail: string;
    adminPassword: string;
  }) {
    this.databasePath = values.databasePath;
    this.sessionTimeoutMinutes = values.sessionTimeoutMinutes;
    this.aiProvider = values.aiProvider;
    this.geminiApiKey = values.geminiApiKey;
    this.groqApiKey = values.groqApiKey;
    this.geminiModel = values.geminiModel;
    this.groqModel = values.groqModel;
    this.aiTimeoutMs = values.aiTimeoutMs;
    this.notificationLogPath = values.notificationLogPath;
    this.adminName = values.adminName;
    this.adminEmail = values.adminEmail;
    this.adminPassword = values.adminPassword;
  }

  public static load(environment?: NodeJS.ProcessEnv): AppConfig {
    const settings = environment ?? AppConfig.loadProcessEnvironment();

    const sessionTimeoutMinutes = AppConfig.readPositiveInteger(
      settings.SESSION_TIMEOUT_MINUTES,
      15,
      "SESSION_TIMEOUT_MINUTES"
    );

    return new AppConfig({
      databasePath: AppConfig.readPath(
        settings.DATABASE_PATH,
        "data/spam-scam-detector.db"
      ),
      sessionTimeoutMinutes,
      aiProvider: AppConfig.readAiProvider(settings.AI_PROVIDER),
      geminiApiKey: settings.GEMINI_API_KEY ?? "",
      groqApiKey: settings.GROQ_API_KEY ?? "",
      geminiModel: AppConfig.readText(settings.GEMINI_MODEL, "gemini-2.0-flash"),
      groqModel: AppConfig.readText(settings.GROQ_MODEL, "llama-3.1-8b-instant"),
      aiTimeoutMs: AppConfig.readPositiveInteger(
        settings.AI_TIMEOUT_MS,
        8000,
        "AI_TIMEOUT_MS"
      ),
      notificationLogPath: AppConfig.readPath(
        settings.NOTIFICATION_LOG_PATH,
        "logs/notifications.log"
      ),
      adminName: AppConfig.readText(settings.ADMIN_NAME, "System Admin"),
      adminEmail: AppConfig.readText(
        settings.ADMIN_EMAIL,
        "admin@spamscam.local"
      ).toLowerCase(),
      adminPassword: AppConfig.readRequiredAdminPassword(settings.ADMIN_PASSWORD),
    });
  }

  private static loadProcessEnvironment(): NodeJS.ProcessEnv {
    dotenv.config({ quiet: true });
    return process.env;
  }

  private static readText(value: string | undefined, fallback: string): string {
    return value && value.trim().length > 0 ? value.trim() : fallback;
  }

  private static readRequiredAdminPassword(value: string | undefined): string {
    if (value === undefined || value.trim() === "") {
      throw new AppError("ADMIN_PASSWORD is required.");
    }

    return value.trim();
  }

  private static readPath(value: string | undefined, fallback: string): string {
    const chosenPath = value && value.trim().length > 0 ? value.trim() : fallback;
    return path.normalize(chosenPath);
  }

  private static readPositiveInteger(
    value: string | undefined,
    fallback: number,
    settingName: string
  ): number {
    if (value === undefined || value.trim() === "") {
      return fallback;
    }

    const parsedValue = Number(value);
    if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
      throw new AppError(`${settingName} must be a positive integer.`);
    }

    return parsedValue;
  }

  private static readAiProvider(value: string | undefined): AiProviderName {
    const provider = (value ?? "gemini").trim().toLowerCase();
    if (provider === "gemini" || provider === "groq") {
      return provider;
    }

    throw new AppError("AI_PROVIDER must be gemini or groq.");
  }
}
