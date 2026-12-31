import { AiReviewAdvice } from "./AiReviewAdvice";
import { ScamCategory } from "./ScamCategory";
import { Verdict } from "./Verdict";

export class AiCheckAnalysis {
  public constructor(
    public readonly explanation: string,
    public readonly category: ScamCategory,
    public readonly recommendedAction: string,
    public readonly ruleScore: number,
    public readonly aiScoreAdjustment: number,
    public readonly finalScore: number,
    public readonly finalVerdict: Verdict,
    public readonly secondOpinionReason: string,
    public readonly usedFallback: boolean,
    public readonly fallbackMessage: string,
    public readonly reviewAdvice: AiReviewAdvice | undefined = undefined
  ) {}
}
