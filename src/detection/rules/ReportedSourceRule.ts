import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { SourceType } from "../../models/SourceType";
import { IDetectionRule } from "../IDetectionRule";
import { ReportCountLookup } from "../ReportCountLookup";
import { RuleConfig } from "../RuleConfig";

export class ReportedSourceRule implements IDetectionRule {
  public readonly id = "reported-source";

  public constructor(
    private readonly reportCounts: ReportCountLookup,
    private readonly config: RuleConfig
  ) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Phone;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const reportCount = this.reportCounts.countReports(
      SourceType.Phone,
      input.phoneNumber
    );
    if (reportCount <= this.config.reportCountThreshold) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        `Reported by ${reportCount} users`,
        this.config.weights.reportedSource,
        input.phoneNumber
      )
    );
  }
}
