import { DetectionResult } from "../models/DetectionResult";

export class ResultPrinter {
  public print(result: DetectionResult): void {
    console.log("Analyzing...");
    console.log(`Risk Score : ${result.score} / 100`);
    console.log(`Verdict    : ${result.verdict}`);
    console.log("Triggered Rules:");
    if (result.triggeredRules.length === 0) {
      console.log("None");
    }

    for (const rule of result.triggeredRules) {
      const detail =
        rule.detail !== "" && rule.detail !== rule.ruleName
          ? ` (${rule.detail})`
          : "";
      console.log(`[+${rule.points}] ${rule.ruleName}${detail}`);
    }
    console.log(result.summary);
  }
}
