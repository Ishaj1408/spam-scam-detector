import { ParsedCheckAnalysis } from "./AiResponseParser";
import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { DetectionResult } from "../models/DetectionResult";

export function toCheckAnalysis(
  result: DetectionResult,
  parsed: ParsedCheckAnalysis
): AiCheckAnalysis {
  return new AiCheckAnalysis(
    parsed.explanation,
    parsed.category,
    parsed.recommendedAction,
    result.score,
    parsed.scoreAdjustment,
    result.score,
    result.verdict,
    parsed.secondOpinionReason,
    false,
    ""
  );
}
