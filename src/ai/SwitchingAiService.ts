import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { AiReviewAdvice } from "../models/AiReviewAdvice";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { ScamReport } from "../models/ScamReport";
import { IAIService } from "./IAIService";

export class SwitchingAiService implements IAIService {
  public constructor(private readonly currentService: () => IAIService) {}

  public analyzeCheck(
    input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis> {
    return this.currentService().analyzeCheck(input, result);
  }

  public reviewReport(report: ScamReport): Promise<AiReviewAdvice> {
    return this.currentService().reviewReport(report);
  }
}
