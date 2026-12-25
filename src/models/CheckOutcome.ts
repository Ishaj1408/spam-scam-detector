import { AiCheckAnalysis } from "./AiCheckAnalysis";
import { DetectionResult } from "./DetectionResult";

export class CheckOutcome {
  public constructor(
    public readonly result: DetectionResult,
    public readonly analysis: AiCheckAnalysis
  ) {}
}
