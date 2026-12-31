import { AiResponseParser } from "../../src/ai/AiResponseParser";
import { AiServiceFactory } from "../../src/ai/AiServiceFactory";
import { GeminiAdapter } from "../../src/ai/GeminiAdapter";
import { GroqAdapter } from "../../src/ai/GroqAdapter";
import { HttpClient } from "../../src/ai/HttpClient";
import { AppConfig } from "../../src/config/AppConfig";
import { AppError } from "../../src/errors/AppError";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ScamCategory } from "../../src/models/ScamCategory";
import { Verdict } from "../../src/models/Verdict";

class StubHttpClient implements HttpClient {
  public lastUrl = "";
  public lastHeaders: Record<string, string> = {};

  public constructor(private readonly response: unknown) {}

  public async postJson(
    url: string,
    headers: Record<string, string>
  ): Promise<unknown> {
    this.lastUrl = url;
    this.lastHeaders = headers;
    return this.response;
  }
}

const sampleResult = new DetectionResult(45, Verdict.Suspicious, [], "suspicious");
const sampleInput = new CheckInput(
  InputType.Message,
  "",
  "",
  "Your bank account needs KYC verification."
);
const sampleJson = JSON.stringify({
  explanation: "This message pretends to be from your bank.",
  category: "FAKE_KYC",
  recommendedAction: "Do not share codes. Contact the bank through the official app.",
  secondOpinion: { scoreAdjustment: 10, reason: "KYC wording raises the risk." },
});

describe("AI adapters", () => {
  it("reads a Gemini JSON explanation", async () => {
    const httpClient = new StubHttpClient({
      candidates: [{ content: { parts: [{ text: sampleJson }] } }],
    });
    const adapter = new GeminiAdapter(httpClient, "test-key", "gemini-2.0-flash", 1000);

    const analysis = await adapter.analyzeCheck(sampleInput, sampleResult);

    expect(httpClient.lastUrl).toContain("gemini-2.0-flash");
    expect(httpClient.lastUrl).not.toContain("test-key");
    expect(httpClient.lastUrl).not.toContain("key=");
    expect(httpClient.lastHeaders["x-goog-api-key"]).toBe("test-key");
    expect(analysis.category).toBe(ScamCategory.FakeKyc);
    expect(analysis.explanation).toContain("bank");
    expect(analysis.aiScoreAdjustment).toBe(10);
  });

  it("reads a Groq JSON explanation", async () => {
    const httpClient = new StubHttpClient({
      choices: [{ message: { content: sampleJson } }],
    });
    const adapter = new GroqAdapter(
      httpClient,
      "test-key",
      "llama-3.1-8b-instant",
      1000
    );

    const analysis = await adapter.analyzeCheck(sampleInput, sampleResult);

    expect(httpClient.lastHeaders.Authorization).toBe("Bearer test-key");
    expect(analysis.recommendedAction).toContain("official app");
  });

  it("rejects a missing Gemini API key", async () => {
    const adapter = new GeminiAdapter(
      new StubHttpClient({}),
      "",
      "gemini-2.0-flash",
      1000
    );

    await expect(adapter.analyzeCheck(sampleInput, sampleResult)).rejects.toThrow(
      AppError
    );
  });

  it("selects Groq when that provider is configured", () => {
    const service = new AiServiceFactory(new StubHttpClient({})).create(
      AppConfig.load({
        AI_PROVIDER: "groq",
        GROQ_API_KEY: "abc",
        ADMIN_PASSWORD: "Admin1234",
      })
    );

    expect(service).toBeInstanceOf(GroqAdapter);
  });

  it("parses JSON wrapped in a markdown fence", () => {
    const parsed = new AiResponseParser().parseCheckAnalysis(
      "```json\n" + sampleJson + "\n```"
    );

    expect(parsed.category).toBe(ScamCategory.FakeKyc);
    expect(parsed.scoreAdjustment).toBe(10);
  });

  it("rejects an unknown review recommendation", () => {
    expect(() =>
      new AiResponseParser().parseReviewAdvice(
        JSON.stringify({
          category: "PHISHING",
          explanation: "Looks risky.",
          reviewRecommendation: "MAYBE",
          shouldBlacklist: true,
          reason: "unclear",
        })
      )
    ).toThrow(AppError);
  });
});
