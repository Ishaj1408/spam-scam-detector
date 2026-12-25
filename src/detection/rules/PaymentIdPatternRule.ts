import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { containsKeyword } from "../../utils/TextExtractors";

export class PaymentIdPatternRule implements IDetectionRule {
  public readonly id = "payment-id-pattern";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.PaymentId;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    if (!containsKeyword(input.paymentId, this.config.paymentIdKeywords)) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Suspicious payment ID pattern",
        this.config.weights.suspiciousPaymentId,
        input.paymentId
      )
    );
  }
}
