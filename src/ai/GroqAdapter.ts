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

export class GroqAdapter implements IAIService {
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
    const rawText = await this.complete(this.prompts.checkPrompt(input, result));
    return toCheckAnalysis(result, this.parser.parseCheckAnalysis(rawText));
  }

  public async reviewReport(report: ScamReport): Promise<AiReviewAdvice> {
    const rawText = await this.complete(this.prompts.reportPrompt(report));
    return this.parser.parseReviewAdvice(rawText);
  }

  private async complete(userPrompt: string): Promise<string> {
    if (this.apiKey.trim() === "") {
      throw new AppError("Groq API key is not configured.");
    }

    const response = await this.httpClient.postJson(
      "https://api.groq.com/openai/v1/chat/completions",
      { Authorization: `Bearer ${this.apiKey}` },
      {
        model: this.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: this.prompts.systemPrompt() },
          { role: "user", content: userPrompt },
        ],
      },
      this.timeoutMs
    );

    return this.readText(response);
  }

  private readText(response: unknown): string {
    const choices = this.readArray(this.readObject(response).choices);
    const message = this.readObject(this.readObject(choices[0]).message);
    const text = message.content;
    if (typeof text !== "string" || text.trim() === "") {
      throw new AppError("Groq returned an empty response.");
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
