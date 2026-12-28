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
    this.notificationLogPath = values.notificationLogPath;
    this.adminName = values.adminName;
    this.adminEmail = values.adminEmail;
    this.adminPassword = values.adminPassword;
  }

  public static load(environment: NodeJS.ProcessEnv = process.env): AppConfig {
    dotenv.config({ quiet: true });

    const sessionTimeoutMinutes = AppConfig.readPositiveInteger(
      environment.SESSION_TIMEOUT_MINUTES,
      15,
      "SESSION_TIMEOUT_MINUTES"
    );

    return new AppConfig({
      databasePath: AppConfig.readPath(
        environment.DATABASE_PATH,
        "data/spam-scam-detector.db"
      ),
      sessionTimeoutMinutes,
      aiProvider: AppConfig.readAiProvider(environment.AI_PROVIDER),
      geminiApiKey: environment.GEMINI_API_KEY ?? "",
      groqApiKey: environment.GROQ_API_KEY ?? "",
      notificationLogPath: AppConfig.readPath(
        environment.NOTIFICATION_LOG_PATH,
        "logs/notifications.log"
      ),
      adminName: AppConfig.readText(environment.ADMIN_NAME, "System Admin"),
      adminEmail: AppConfig.readText(
        environment.ADMIN_EMAIL,
        "admin@spamscam.local"
      ).toLowerCase(),
      adminPassword: AppConfig.readRequiredAdminPassword(environment.ADMIN_PASSWORD),
    });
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
