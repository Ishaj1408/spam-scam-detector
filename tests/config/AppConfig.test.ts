import dotenv from "dotenv";
import { AppConfig } from "../../src/config/AppConfig";
import { AppError } from "../../src/errors/AppError";

describe("AppConfig", () => {
  it("uses default paths and session timeout when settings are missing", () => {
    const config = AppConfig.load({});

    expect(config.databasePath).toContain("spam-scam-detector.db");
    expect(config.sessionTimeoutMinutes).toBe(15);
    expect(config.aiProvider).toBe("gemini");
    expect(config.notificationLogPath).toContain("notifications.log");
  });

  it("reads database path and Groq as the active AI provider", () => {
    const config = AppConfig.load({
      DATABASE_PATH: "data/custom.db",
      SESSION_TIMEOUT_MINUTES: "20",
      AI_PROVIDER: "groq",
      GROQ_API_KEY: "test-key",
    });

    expect(config.databasePath).toContain("custom.db");
    expect(config.sessionTimeoutMinutes).toBe(20);
    expect(config.aiProvider).toBe("groq");
    expect(config.groqApiKey).toBe("test-key");
  });

  it("rejects an unsupported AI provider", () => {
    expect(() => AppConfig.load({ AI_PROVIDER: "openai" })).toThrow(AppError);
  });

  it("rejects a session timeout that is not a positive integer", () => {
    expect(() => AppConfig.load({ SESSION_TIMEOUT_MINUTES: "0" })).toThrow(
      AppError
    );
  });

  it("does not load dotenv when a test environment object is passed", () => {
    const dotenvConfig = jest.spyOn(dotenv, "config");
    const previousDatabasePath = process.env.DATABASE_PATH;
    process.env.DATABASE_PATH = "data/from-process-env.db";

    try {
      const config = AppConfig.load({});

      expect(dotenvConfig).not.toHaveBeenCalled();
      expect(config.databasePath).toContain("spam-scam-detector.db");
      expect(config.databasePath).not.toContain("from-process-env.db");
    } finally {
      dotenvConfig.mockRestore();
      if (previousDatabasePath === undefined) {
        delete process.env.DATABASE_PATH;
      } else {
        process.env.DATABASE_PATH = previousDatabasePath;
      }
    }
  });

  it("loads dotenv when no environment object is passed", () => {
    const dotenvConfig = jest
      .spyOn(dotenv, "config")
      .mockReturnValue({ parsed: {} });

    try {
      AppConfig.load();
      expect(dotenvConfig).toHaveBeenCalledTimes(1);
    } finally {
      dotenvConfig.mockRestore();
    }
  });
});
