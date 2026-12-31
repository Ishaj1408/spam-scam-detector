import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { RuleHit } from "../models/RuleHit";
import { Verdict } from "../models/Verdict";
import { IDetectionRule } from "./IDetectionRule";
import { ScoreThresholds } from "./RuleConfig";

export class DetectionEngine {
  public constructor(
    private readonly rules: IDetectionRule[],
    private readonly thresholds: ScoreThresholds
  ) {}

  public evaluate(input: CheckInput): DetectionResult {
    const triggeredRules = this.collectHits(input);
    const score = Math.min(
      triggeredRules.reduce((total, hit) => total + hit.points, 0),
      100
    );

    return new DetectionResult(
      score,
      this.toVerdict(score),
      triggeredRules,
      this.buildSummary(triggeredRules, score)
    );
  }

  private collectHits(input: CheckInput): RuleHit[] {
    const hits: RuleHit[] = [];

    for (const rule of this.rules) {
      if (!rule.appliesTo(input.inputType)) {
        continue;
      }

      const evaluation = rule.evaluate(input);
      if (evaluation.found) {
        hits.push(evaluation.getValue());
      }
    }

    return hits;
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

  private buildSummary(triggeredRules: RuleHit[], score: number): string {
    if (triggeredRules.length === 0) {
      return `No detection rules triggered. Score ${score}.`;
    }

    return `${triggeredRules.length} rule(s) triggered. Score ${score}.`;
  }
}
