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

  private constructor(values: {
    databasePath: string;
    sessionTimeoutMinutes: number;
    aiProvider: AiProviderName;
    geminiApiKey: string;
    groqApiKey: string;
    notificationLogPath: string;
  }) {
    this.databasePath = values.databasePath;
    this.sessionTimeoutMinutes = values.sessionTimeoutMinutes;
    this.aiProvider = values.aiProvider;
    this.geminiApiKey = values.geminiApiKey;
    this.groqApiKey = values.groqApiKey;
    this.notificationLogPath = values.notificationLogPath;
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
      notificationLogPath: AppConfig.readPath(
        settings.NOTIFICATION_LOG_PATH,
        "logs/notifications.log"
      ),
    });
  }

  private static loadProcessEnvironment(): NodeJS.ProcessEnv {
    dotenv.config({ quiet: true });
    return process.env;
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
