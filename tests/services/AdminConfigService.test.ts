import { AppConfig } from "../../src/config/AppConfig";
import { RuntimeSettings } from "../../src/config/RuntimeSettings";
import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { AppError } from "../../src/errors/AppError";
import { CheckInput } from "../../src/models/CheckInput";
import { InputType } from "../../src/models/InputType";
import { SqliteAdminSettingsRepository } from "../../src/repositories/SqliteAdminSettingsRepository";
import { AdminConfigService } from "../../src/services/AdminConfigService";
import { DetectionService } from "../../src/services/DetectionService";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("AdminConfigService", () => {
  let context: AuthTestContext;
  let runtime: RuntimeSettings;
  let adminConfig: AdminConfigService;

  beforeEach(() => {
    context = new AuthTestContext();
    runtime = new RuntimeSettings(
      loadRuleConfig(),
      AppConfig.load({
        DATABASE_PATH: ":memory:",
        ADMIN_EMAIL: "admin@spamscam.local",
        ADMIN_PASSWORD: "Admin1234",
      }),
      new SqliteAdminSettingsRepository(context.database)
    );
    runtime.load();
    adminConfig = new AdminConfigService(runtime, context.sessions, context.auditService);
  });

  afterEach(() => {
    context.close();
  });

  it("lets an admin disable a rule so later checks skip it", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    adminConfig.setRuleEnabled("lookalike-domain", false);

    const detectionService = new DetectionService(
      runtime.ruleConfig,
      context.sourceLists,
      context.reportCounts
    );
    const result = detectionService.detect(
      new CheckInput(
        InputType.Email,
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access."
      )
    );

    expect(result.triggeredRules.map((rule) => rule.ruleId)).not.toContain(
      "lookalike-domain"
    );
    expect(result.score).toBe(58);
  });

  it("updates a rule weight and score thresholds", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    adminConfig.setRuleWeight("urgency-language", 5);
    adminConfig.setThresholds(20, 50, 51);

    expect(runtime.ruleConfig.weights.urgencyLanguage).toBe(5);
    expect(runtime.ruleConfig.thresholds.safeMaxScore).toBe(20);
    expect(adminConfig.thresholds().scamMinScore).toBe(51);
  });

  it("updates keywords and the active AI provider without storing API keys", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    adminConfig.setKeywords("otp", ["otp", "passcode"]);
    const settings = adminConfig.setAiSettings("groq", "llama-3.1-8b-instant", 5000);

    expect(runtime.ruleConfig.keywords.otp).toEqual(["otp", "passcode"]);
    expect(settings.provider).toBe("groq");
    expect(JSON.stringify(runtime.ai)).not.toContain("API_KEY");
  });

  it("blocks a normal user from changing detection settings", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => adminConfig.listRules()).toThrow(AppError);
  });
});
