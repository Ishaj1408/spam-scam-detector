import { AppError } from "../errors/AppError";
import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { ScamReport } from "../models/ScamReport";
import { AiPromptBuilder } from "./AiPromptBuilder";
import { AiResponseParser } from "./AiResponseParser";
import { HttpClient } from "./HttpClient";
import { IAIService } from "./IAIService";
import { toCheckAnalysis } from "./ProviderAnalysisMapper";

export class GeminiAdapter implements IAIService {
  public constructor(
    private readonly httpClient: HttpClient,
    private readonly apiKey: string,
    private readonly model: string,
    private readonly timeoutMs: number,
    private readonly prompts: AiPromptBuilder = new AiPromptBuilder(),
    private readonly parser: AiResponseParser = new AiResponseParser()
  ) {}

  public async analyzeCheck(
    input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis> {
    const rawText = await this.generate(
      `${this.prompts.systemPrompt()}\n${this.prompts.checkPrompt(input, result)}`
    );
    return toCheckAnalysis(result, this.parser.parseCheckAnalysis(rawText));
  }

  public async reviewReport(report: ScamReport): Promise<AiReviewAdvice> {
    const rawText = await this.generate(
      `${this.prompts.systemPrompt()}\n${this.prompts.reportPrompt(report)}`
    );
    return this.parser.parseReviewAdvice(rawText);
  }

  private async generate(prompt: string): Promise<string> {
    if (this.apiKey.trim() === "") {
      throw new AppError("Gemini API key is not configured.");
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
    const response = await this.httpClient.postJson(
      url,
      { "x-goog-api-key": this.apiKey },
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      },
      this.timeoutMs
    );

    return this.readText(response);
  }

  private readText(response: unknown): string {
    const candidates = this.readArray(this.readObject(response).candidates);
    const content = this.readObject(this.readObject(candidates[0]).content);
    const parts = this.readArray(content.parts);
    const text = this.readObject(parts[0]).text;
    if (typeof text !== "string" || text.trim() === "") {
      throw new AppError("Gemini returned an empty response.");
    }

    return text;
  }

  private readObject(value: unknown): Record<string, unknown> {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }

    return {};
  }

  private readArray(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
  }
}
