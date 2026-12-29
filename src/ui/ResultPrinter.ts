import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { CheckOutcome } from "../models/CheckOutcome";
import { DetectionResult } from "../models/DetectionResult";

export class ResultPrinter {
  public print(outcome: CheckOutcome): void {
    this.printRules(outcome.result, outcome.analysis);
    this.printAnalysis(outcome.analysis);
  }

  private printRules(result: DetectionResult, analysis: AiCheckAnalysis): void {
    console.log("Analyzing...");
    if (analysis.aiScoreAdjustment !== 0) {
      console.log(`Rule Score     : ${analysis.ruleScore} / 100`);
      const signedAdjustment =
        analysis.aiScoreAdjustment > 0
          ? `+${analysis.aiScoreAdjustment}`
          : `${analysis.aiScoreAdjustment}`;
      console.log(`AI Adjustment  : ${signedAdjustment}`);
    }
    console.log(`Risk Score : ${analysis.finalScore} / 100`);
    console.log(`Verdict    : ${analysis.finalVerdict}`);
    console.log("Triggered Rules:");
    if (result.triggeredRules.length === 0) {
      console.log("None");
    }

    for (const rule of result.triggeredRules) {
      const detail =
        rule.detail !== "" && rule.detail !== rule.ruleName
          ? ` (${rule.detail})`
          : "";
      console.log(`[+${rule.points}] ${rule.ruleName}${detail}`);
    }
    console.log(result.summary);
  }

  private printAnalysis(analysis: AiCheckAnalysis): void {
    if (analysis.usedFallback) {
      console.log(analysis.fallbackMessage);
    }

    console.log("AI Explanation:");
    console.log(analysis.explanation);
    console.log(`Scam Category: ${analysis.category}`);
    console.log("Recommended Action:");
    console.log(analysis.recommendedAction);

    if (analysis.secondOpinionReason !== "") {
      console.log("Second Opinion:");
      console.log(analysis.secondOpinionReason);
    }

    if (!analysis.reviewAdvice) {
      return;
    }

    console.log("--- AI Review Assistant ---");
    console.log(`Suggested Category: ${analysis.reviewAdvice.category}`);
    console.log(analysis.reviewAdvice.explanation);
    console.log(
      `Recommendation: ${analysis.reviewAdvice.reviewRecommendation}`
    );
    console.log(
      `Blacklist source: ${analysis.reviewAdvice.shouldBlacklist ? "Yes" : "No"}`
    );
    console.log(analysis.reviewAdvice.reason);
  }
}
