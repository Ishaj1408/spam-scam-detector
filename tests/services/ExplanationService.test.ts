import { loadRuleConfig } from "../../src/detection/RuleConfig";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ReportRequest } from "../../src/models/ReportRequest";
import { RuleHit } from "../../src/models/RuleHit";
import { ScamCategory } from "../../src/models/ScamCategory";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";
import { ExplanationService } from "../../src/services/ExplanationService";
import { ReportService } from "../../src/services/ReportService";
import { AuthTestContext } from "../helpers/AuthTestContext";
import { FakeAiService } from "../helpers/FakeAiService";

describe("ExplanationService", () => {
  let context: AuthTestContext;
  let aiService: FakeAiService;
  let explanationService: ExplanationService;

  beforeEach(() => {
    context = new AuthTestContext();
    aiService = new FakeAiService();
    const ruleConfig = loadRuleConfig();
    explanationService = new ExplanationService(
      aiService,
      context.sessions,
      ruleConfig.thresholds,
      ruleConfig.maxAiScoreAdjustment
    );
  });

  afterEach(() => {
    context.close();
  });

  it("returns an AI explanation, category, and recommended action", async () => {
    const analysis = await explanationService.explainCheck(
      new CheckInput(InputType.Message, "", "", "Please share your OTP."),
      suspiciousResult(45)
    );

    expect(analysis.explanation).toContain("trusted brand");
    expect(analysis.category).toBe(ScamCategory.Phishing);
    expect(analysis.recommendedAction).toContain("Do not click");
    expect(analysis.usedFallback).toBe(false);
  });

  it("applies a second opinion only for suspicious rule scores", async () => {
    aiService.scoreAdjustment = 30;

    const analysis = await explanationService.explainCheck(
      new CheckInput(InputType.Url, "", "", "", [], "", "http://paypa1-secure.xyz"),
      suspiciousResult(60)
    );

    expect(analysis.ruleScore).toBe(60);
    expect(analysis.aiScoreAdjustment).toBe(20);
    expect(analysis.finalScore).toBe(80);
    expect(analysis.finalVerdict).toBe(Verdict.Spam);
    expect(analysis.secondOpinionReason).toContain("more dangerous");
  });

  it("does not change a spam verdict with a second opinion", async () => {
    aiService.scoreAdjustment = -20;

    const analysis = await explanationService.explainCheck(
      new CheckInput(InputType.Email, "a@example.com", "Hi", "Hello"),
      new DetectionResult(88, Verdict.Scam, [], "scam")
    );

    expect(analysis.finalScore).toBe(88);
    expect(analysis.finalVerdict).toBe(Verdict.Scam);
    expect(analysis.aiScoreAdjustment).toBe(0);
  });

  it("falls back to rule-based results when the AI provider fails", async () => {
    aiService.fail = true;

    const analysis = await explanationService.explainCheck(
      new CheckInput(InputType.Message, "", "", "You have won a lottery prize."),
      new DetectionResult(
        40,
        Verdict.Suspicious,
        [new RuleHit("lottery", "Lottery or prize language", 20, "lottery")],
        "suspicious"
      )
    );

    expect(analysis.usedFallback).toBe(true);
    expect(analysis.fallbackMessage).toContain("AI assistant unavailable");
    expect(analysis.category).toBe(ScamCategory.Lottery);
    expect(analysis.finalScore).toBe(40);
  });

  it("gives analysts advisory review support for a pending report", async () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    const reports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      24,
      () => context.now
    );
    const report = reports.submit(
      new ReportRequest(SourceType.Phone, "9000000000", "Asked for OTP")
    );

    const advice = await explanationService.reviewReport(report);

    expect(advice.reviewRecommendation).toBe("CONFIRM");
    expect(advice.shouldBlacklist).toBe(true);
    expect(advice.reason).toContain("report details");
  });

  it("returns a neutral report advisory when the AI provider fails", async () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    const reports = new ReportService(
      context.scamReports,
      context.reportCounts,
      context.sourceLists,
      context.sessions,
      context.database,
      24,
      () => context.now
    );
    const report = reports.submit(
      new ReportRequest(SourceType.Phone, "9000000000", "Asked for OTP")
    );
    aiService.fail = true;

    const advice = await explanationService.reviewReport(report);

    expect(advice.reviewRecommendation).toBe("REVIEW");
    expect(advice.shouldBlacklist).toBe(false);
    expect(advice.explanation).toContain("AI service was unavailable");
    expect(advice.reason).toContain("AI service was unavailable");
  });
});

function suspiciousResult(score: number): DetectionResult {
  return new DetectionResult(
    score,
    Verdict.Suspicious,
    [new RuleHit("lookalike", "Look-alike domain", 30, "paypa1 vs paypal")],
    "suspicious"
  );
}
