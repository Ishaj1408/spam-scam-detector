import { AppError } from "../errors/AppError";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { parseScamCategory, ScamCategory } from "../models/ScamCategory";

export interface ParsedCheckAnalysis {
  explanation: string;
  category: ScamCategory;
  recommendedAction: string;
  scoreAdjustment: number;
  secondOpinionReason: string;
}

export class AiResponseParser {
  public parseCheckAnalysis(rawText: string): ParsedCheckAnalysis {
    const payload = this.parseObject(rawText);
    const secondOpinion = this.readObject(payload.secondOpinion);

    return {
      explanation: this.readRequiredText(payload.explanation, "explanation"),
      category: parseScamCategory(this.readText(payload.category)),
      recommendedAction: this.readRequiredText(
        payload.recommendedAction,
        "recommendedAction"
      ),
      scoreAdjustment: this.readAdjustment(secondOpinion.scoreAdjustment),
      secondOpinionReason: this.readText(secondOpinion.reason),
    };
  }

  public parseReviewAdvice(rawText: string): AiReviewAdvice {
    const payload = this.parseObject(rawText);
    const recommendation = this.readReviewRecommendation(
      payload.reviewRecommendation
    );

    return new AiReviewAdvice(
      parseScamCategory(this.readText(payload.category)),
      this.readRequiredText(payload.explanation, "explanation"),
      recommendation,
      payload.shouldBlacklist === true,
      this.readRequiredText(payload.reason, "reason")
    );
  }

  private parseObject(rawText: string): Record<string, unknown> {
    const jsonText = this.extractJson(rawText);
    try {
      const parsed = JSON.parse(jsonText) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch (error) {
      throw new AppError("AI provider returned invalid JSON.", error);
    }

    throw new AppError("AI provider returned an unexpected response.");
  }

  private extractJson(rawText: string): string {
    const trimmed = rawText.trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return fenced[1].trim();
    }

    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return trimmed.slice(start, end + 1);
    }

    return trimmed;
  }

  private readObject(value: unknown): Record<string, unknown> {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }

    return {};
  }

  private readRequiredText(value: unknown, fieldName: string): string {
    const text = this.readText(value);
    if (text === "") {
      throw new AppError(`AI provider omitted ${fieldName}.`);
    }

    return text;
  }

  private readText(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private readReviewRecommendation(value: unknown): "CONFIRM" | "REJECT" {
    const recommendation = this.readText(value).trim().toUpperCase();
    if (recommendation === "CONFIRM" || recommendation === "REJECT") {
      return recommendation;
    }

    throw new AppError("AI provider returned an unknown review recommendation.");
  }

  private readAdjustment(value: unknown): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return 0;
    }

    return Math.trunc(value);
  }
}
