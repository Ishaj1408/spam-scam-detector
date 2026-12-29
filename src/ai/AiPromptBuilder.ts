import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { ScamReport } from "../models/ScamReport";

const SYSTEM_RULES = [
  "You are a defensive spam and scam analyst.",
  "Analyze only the supplied text. Never tell the user to visit a link, call a number, or reply to a sender.",
  "Return JSON only. Do not include markdown.",
].join(" ");

export class AiPromptBuilder {
  public systemPrompt(): string {
    return SYSTEM_RULES;
  }

  public checkPrompt(input: CheckInput, result: DetectionResult): string {
    const triggeredRules = result.triggeredRules.map((rule) => ({
      name: rule.ruleName,
      points: rule.points,
      detail: rule.detail,
    }));

    return JSON.stringify({
      task: "Explain this detection result, classify the scam category, recommend a safe action, and give a second opinion only when the rule verdict is SUSPICIOUS.",
      categories: [
        "PHISHING",
        "LOTTERY",
        "FAKE_KYC",
        "JOB_SCAM",
        "DELIVERY_SCAM",
        "INVESTMENT_SCAM",
        "OTHERS",
      ],
      inputType: input.inputType,
      sender: input.sender,
      subject: this.redactSecrets(input.subject),
      body: this.redactSecrets(input.body),
      attachmentNames: input.attachmentNames,
      phoneNumber: input.phoneNumber,
      url: input.url,
      paymentId: input.paymentId,
      ruleScore: result.score,
      ruleVerdict: result.verdict,
      triggeredRules,
      responseShape: {
        explanation: "plain English",
        category: "one category",
        recommendedAction: "safe next step such as ignore, delete, block, or report",
        secondOpinion: {
          scoreAdjustment: "integer from -20 to 20, used only for SUSPICIOUS",
          reason: "why the verdict should stay, rise, or fall",
        },
      },
    });
  }

  public reportPrompt(report: ScamReport): string {
    return JSON.stringify({
      task: "Advise an analyst on a pending scam report. The analyst makes the final decision.",
      reportId: report.id,
      sourceType: report.sourceType,
      value: report.value,
      description: this.redactSecrets(report.description),
      responseShape: {
        category: "PHISHING, LOTTERY, FAKE_KYC, JOB_SCAM, DELIVERY_SCAM, INVESTMENT_SCAM, or OTHERS",
        explanation: "why the source looks risky or weak",
        reviewRecommendation: "CONFIRM or REJECT",
        shouldBlacklist: "boolean",
        reason: "short advisory reason",
      },
    });
  }

  private redactSecrets(text: string): string {
    return text
      .replace(
        /\b((?:otp|pin|password|cvv|one[-\s]?time(?:\s+password)?)\b[^0-9]{0,24})\d{4,8}\b/gi,
        "$1[redacted]"
      )
      .replace(
        /\b\d{4,8}\b(?=[^0-9]{0,24}\b(?:otp|pin|password|cvv|one[-\s]?time(?:\s+password)?)\b)/gi,
        "[redacted]"
      );
  }
}
