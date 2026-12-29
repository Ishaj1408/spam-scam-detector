import { AiPromptBuilder } from "../../src/ai/AiPromptBuilder";
import { CheckInput } from "../../src/models/CheckInput";
import { DetectionResult } from "../../src/models/DetectionResult";
import { InputType } from "../../src/models/InputType";
import { ReportStatus } from "../../src/models/ReportStatus";
import { ScamReport } from "../../src/models/ScamReport";
import { SourceType } from "../../src/models/SourceType";
import { Verdict } from "../../src/models/Verdict";

describe("AiPromptBuilder", () => {
  it("redacts OTP-like codes before sending check or report text", () => {
    const prompts = new AiPromptBuilder();
    const checkPrompt = prompts.checkPrompt(
      new CheckInput(
        InputType.Message,
        "",
        "",
        "Your OTP is 482913. Do not share it."
      ),
      new DetectionResult(40, Verdict.Suspicious, [], "suspicious")
    );
    const reportPrompt = prompts.reportPrompt(
      new ScamReport(
        "RPT-1001",
        SourceType.Phone,
        "9000000000",
        "Caller asked for OTP 482913",
        "USR-1001",
        ReportStatus.Pending,
        "",
        "2026-12-22T00:00:00.000Z",
        ""
      )
    );

    expect(checkPrompt).toContain("[redacted]");
    expect(checkPrompt).not.toContain("482913");
    expect(reportPrompt).toContain("[redacted]");
    expect(reportPrompt).not.toContain("482913");
  });
});
