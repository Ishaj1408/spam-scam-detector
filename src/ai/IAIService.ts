import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { ScamReport } from "../models/ScamReport";

export interface IAIService {
  analyzeCheck(
    input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis>;
  reviewReport(report: ScamReport): Promise<AiReviewAdvice>;
}
