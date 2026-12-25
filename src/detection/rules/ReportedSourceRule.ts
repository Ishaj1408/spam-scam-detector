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
    return inputType === InputType.Phone || inputType === InputType.PaymentId;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const source = this.sourceOf(input);
    if (!source) {
      return LookupResult.miss();
    }

    const reportCount = this.reportCounts.countReports(
      source.sourceType,
      source.value
    );
    if (reportCount <= this.config.reportCountThreshold) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        `Reported by ${reportCount} users`,
        this.config.weights.reportedSource,
        source.value
      )
    );
  }

  private sourceOf(
    input: CheckInput
  ): { sourceType: SourceType; value: string } | undefined {
    if (input.inputType === InputType.Phone) {
      return { sourceType: SourceType.Phone, value: input.phoneNumber };
    }
    if (input.inputType === InputType.PaymentId) {
      return { sourceType: SourceType.PaymentId, value: input.paymentId };
    }

    return undefined;
  }
}
