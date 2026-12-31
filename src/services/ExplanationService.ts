import { IAIService } from "../ai/IAIService";
import { RuleBasedExplanation } from "../ai/RuleBasedExplanation";
import { ScoreThresholds } from "../detection/RuleConfig";
import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { ScamReport } from "../models/ScamReport";
import { UserRole } from "../models/UserRole";
import { Verdict } from "../models/Verdict";
import { NotificationService } from "./NotificationService";
import { SessionService } from "./SessionService";

export class ExplanationService {
  public constructor(
    private readonly aiService: IAIService,
    private readonly sessions: SessionService,
    private readonly thresholds: ScoreThresholds,
    private readonly maxAiScoreAdjustment: number,
    private readonly notifications?: NotificationService,
    private readonly fallback: RuleBasedExplanation = new RuleBasedExplanation()
  ) {}

  public async explainCheck(
    input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis> {
    const analysis = await this.readCheckAnalysis(input, result);
    const withOpinion = this.applySecondOpinion(result, analysis);
    this.notifyIfAiRaisedRisk(result, withOpinion);
    return this.withReviewAdvice(withOpinion);
  }

  private notifyIfAiRaisedRisk(
    result: DetectionResult,
    analysis: AiCheckAnalysis
  ): void {
    if (
      result.verdict === Verdict.Spam ||
      result.verdict === Verdict.Scam ||
      (analysis.finalVerdict !== Verdict.Spam &&
        analysis.finalVerdict !== Verdict.Scam)
    ) {
      return;
    }

    try {
      this.notifications?.notifyHighRisk(
        new DetectionResult(
          analysis.finalScore,
          analysis.finalVerdict,
          result.triggeredRules,
          result.summary
        )
      );
    } catch {
      // A completed check result is returned even if notification delivery fails.
    }
  }

  public async reviewReport(report: ScamReport): Promise<AiReviewAdvice> {
    try {
      return await this.aiService.reviewReport(report);
    } catch {
      return this.fallback.forReport(report);
    }
  }

  private async readCheckAnalysis(
    input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis> {
    try {
      return await this.aiService.analyzeCheck(input, result);
    } catch {
      return this.fallback.forCheck(result);
    }
  }

  private applySecondOpinion(
    result: DetectionResult,
    analysis: AiCheckAnalysis
  ): AiCheckAnalysis {
    if (result.verdict !== Verdict.Suspicious || analysis.usedFallback) {
      return new AiCheckAnalysis(
        analysis.explanation,
        analysis.category,
        analysis.recommendedAction,
        result.score,
        0,
        result.score,
        result.verdict,
        "",
        analysis.usedFallback,
        analysis.fallbackMessage
      );
    }

    const adjustment = this.clampAdjustment(analysis.aiScoreAdjustment);
    const finalScore = Math.min(100, Math.max(0, result.score + adjustment));
    return new AiCheckAnalysis(
      analysis.explanation,
      analysis.category,
      analysis.recommendedAction,
      result.score,
      adjustment,
      finalScore,
      this.toVerdict(finalScore),
      analysis.secondOpinionReason,
      false,
      ""
    );
  }

  private withReviewAdvice(analysis: AiCheckAnalysis): AiCheckAnalysis {
    if (!this.sessions.isActive()) {
      return analysis;
    }

    const role = this.sessions.requireUser().role;
    const isReviewer = role === UserRole.Admin || role === UserRole.Analyst;
    if (!isReviewer || analysis.finalVerdict === Verdict.Safe) {
      return analysis;
    }

    const shouldBlacklist =
      analysis.finalVerdict === Verdict.Spam ||
      analysis.finalVerdict === Verdict.Scam;
    return new AiCheckAnalysis(
      analysis.explanation,
      analysis.category,
      analysis.recommendedAction,
      analysis.ruleScore,
      analysis.aiScoreAdjustment,
      analysis.finalScore,
      analysis.finalVerdict,
      analysis.secondOpinionReason,
      analysis.usedFallback,
      analysis.fallbackMessage,
      new AiReviewAdvice(
        analysis.category,
        analysis.explanation,
        shouldBlacklist ? "CONFIRM" : "REJECT",
        shouldBlacklist,
        "Advisory only. The analyst makes the final decision."
      )
    );
  }

  private clampAdjustment(adjustment: number): number {
    return Math.min(
      this.maxAiScoreAdjustment,
      Math.max(-this.maxAiScoreAdjustment, adjustment)
    );
  }

  private toVerdict(score: number): Verdict {
    if (score <= this.thresholds.safeMaxScore) {
      return Verdict.Safe;
    }
    if (
      score <= this.thresholds.suspiciousMaxScore ||
      score < this.thresholds.scamMinScore
    ) {
      return Verdict.Suspicious;
    }
    if (score < this.thresholds.scamMinScore + 15) {
      return Verdict.Spam;
    }
    return Verdict.Scam;
  }
}
