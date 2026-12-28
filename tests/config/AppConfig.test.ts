import { AppConfig } from "../../src/config/AppConfig";
import { AppError } from "../../src/errors/AppError";

describe("AppConfig", () => {
  it("uses default paths and session timeout when settings are missing", () => {
    const config = AppConfig.load({ ADMIN_PASSWORD: "Admin1234" });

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
      ADMIN_PASSWORD: "Admin1234",
    });

    expect(config.databasePath).toContain("custom.db");
    expect(config.sessionTimeoutMinutes).toBe(20);
    expect(config.aiProvider).toBe("groq");
    expect(config.groqApiKey).toBe("test-key");
  });

  it("rejects an unsupported AI provider", () => {
    expect(() =>
      AppConfig.load({ AI_PROVIDER: "openai", ADMIN_PASSWORD: "Admin1234" })
    ).toThrow(AppError);
  });

  it("rejects a session timeout that is not a positive integer", () => {
    expect(() =>
      AppConfig.load({
        SESSION_TIMEOUT_MINUTES: "0",
        ADMIN_PASSWORD: "Admin1234",
      })
    ).toThrow(AppError);
  });

  it("requires an explicit admin password", () => {
    expect(() => AppConfig.load({})).toThrow("ADMIN_PASSWORD is required.");
  });
});
