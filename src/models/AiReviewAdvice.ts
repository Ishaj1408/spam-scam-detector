import { ScamCategory } from "./ScamCategory";

export class AiReviewAdvice {
  public constructor(
    public readonly category: ScamCategory,
    public readonly explanation: string,
    public readonly reviewRecommendation: "CONFIRM" | "REJECT" | "REVIEW",
    public readonly shouldBlacklist: boolean,
    public readonly reason: string
  ) {}
}
