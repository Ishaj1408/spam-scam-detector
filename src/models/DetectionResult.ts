import { RuleHit } from "./RuleHit";
import { Verdict } from "./Verdict";

export class DetectionResult {
  public constructor(
    public readonly score: number,
    public readonly verdict: Verdict,
    public readonly triggeredRules: RuleHit[],
    public readonly summary: string
  ) {}
}
