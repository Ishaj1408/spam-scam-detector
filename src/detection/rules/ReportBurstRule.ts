import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { SourceType } from "../../models/SourceType";
import { IDetectionRule } from "../IDetectionRule";
import { ReportCountLookup } from "../ReportCountLookup";
import { RuleConfig } from "../RuleConfig";

export class ReportBurstRule implements IDetectionRule {
  public readonly id = "report-burst";

  public constructor(
    private readonly reportCounts: ReportCountLookup,
    private readonly config: RuleConfig,
    private readonly clock: () => Date = () => new Date()
  ) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Phone;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const windowStart = new Date(
      this.clock().getTime() - this.config.reportWindowHours * 60 * 60 * 1000
    );
    const recentCount = this.reportCounts.countRecentReports(
      SourceType.Phone,
      input.phoneNumber,
      windowStart.toISOString()
    );
    if (recentCount <= this.config.reportBurstThreshold) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Repeated reports in a short time",
        this.config.weights.reportBurst,
        `${recentCount} reports`
      )
    );
  }
}
