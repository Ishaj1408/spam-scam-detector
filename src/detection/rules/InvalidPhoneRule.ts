import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";

export class InvalidPhoneRule implements IDetectionRule {
  public readonly id = "invalid-phone";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Phone;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const digits = input.phoneNumber.replace(/[^\d+]/g, "");
    const digitCount = digits.replace(/\D/g, "").length;
    if (digitCount >= 10 && digitCount <= 15) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Invalid phone length",
        this.config.weights.invalidPhone,
        input.phoneNumber
      )
    );
  }
}
