import { IAIService } from "../../src/ai/IAIService";
import { AiCheckAnalysis } from "../../src/models/AiCheckAnalysis";
import { AiReviewAdvice } from "../../src/models/AiReviewAdvice";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { ScamCategory } from "../../src/models/ScamCategory";
import { ScamReport } from "../../src/models/ScamReport";

export class FakeAiService implements IAIService {
  public fail = false;
  public scoreAdjustment = 0;
  public secondOpinionReason = "The content looks more dangerous than the rules alone.";

  public async analyzeCheck(
    _input: CheckInput,
    result: DetectionResult
  ): Promise<AiCheckAnalysis> {
    if (this.fail) {
      throw new Error("provider down");
    }

    return new AiCheckAnalysis(
      "This message pretends to be from a trusted brand.",
      ScamCategory.Phishing,
      "Do not click the link. Delete the message and report it.",
      result.score,
      this.scoreAdjustment,
      result.score,
      result.verdict,
      this.secondOpinionReason,
      false,
      ""
    );
  }

  public async reviewReport(_report: ScamReport): Promise<AiReviewAdvice> {
    if (this.fail) {
      throw new Error("provider down");
    }

    return new AiReviewAdvice(
      ScamCategory.Phishing,
      "The reported source matches a phishing pattern.",
      "CONFIRM",
      true,
      "Confirm only after checking the report details."
    );
  }
}
