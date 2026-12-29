import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { DetectionResult } from "../models/DetectionResult";
import { ScamCategory } from "../models/ScamCategory";
import { ScamReport } from "../models/ScamReport";
import { Verdict } from "../models/Verdict";

const FALLBACK_MESSAGE =
  "AI assistant unavailable. Showing rule-based results.";

export class RuleBasedExplanation {
  public forCheck(result: DetectionResult): AiCheckAnalysis {
    return new AiCheckAnalysis(
      this.checkExplanation(result),
      this.categoryFromRules(result),
      this.actionForVerdict(result.verdict),
      result.score,
      0,
      result.score,
      result.verdict,
      "",
      true,
      FALLBACK_MESSAGE
    );
  }

  public forReport(report: ScamReport): AiReviewAdvice {
    return new AiReviewAdvice(
      ScamCategory.Others,
      `AI service was unavailable. Review the reported ${report.sourceType} value and the reporter description before deciding.`,
      "REVIEW",
      false,
      "AI service was unavailable. The analyst should decide without an AI confirm or blacklist recommendation."
    );
  }

  private checkExplanation(result: DetectionResult): string {
    if (result.triggeredRules.length === 0) {
      return "No detection rules triggered for this content.";
    }

    const ruleNames = result.triggeredRules.map((rule) => rule.ruleName).join(", ");
    return `The rule engine flagged this content because of: ${ruleNames}.`;
  }

  private categoryFromRules(result: DetectionResult): ScamCategory {
    const names = result.triggeredRules.map((rule) => rule.ruleName.toLowerCase());
    if (names.some((name) => name.includes("lottery"))) {
      return ScamCategory.Lottery;
    }
    if (
      names.some(
        (name) =>
          name.includes("look-alike") ||
          name.includes("otp") ||
          name.includes("shortened")
      )
    ) {
      return ScamCategory.Phishing;
    }

    return ScamCategory.Others;
  }

  private actionForVerdict(verdict: Verdict): string {
    if (verdict === Verdict.Spam || verdict === Verdict.Scam) {
      return "Do not click links or share codes. Delete the content and report it.";
    }
    if (verdict === Verdict.Suspicious) {
      return "Do not click links or share codes. Verify through an official channel before acting.";
    }

    return "No action is required unless the content is unexpected.";
  }
}
