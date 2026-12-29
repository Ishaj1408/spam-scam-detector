import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { digitsOf, nationalDigitsOf } from "../../utils/PhoneValidators";
import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";

export class RiskyPhonePatternRule implements IDetectionRule {
  public readonly id = "risky-phone-pattern";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Phone;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const digits = digitsOf(input.phoneNumber);
    const nationalDigits = nationalDigitsOf(input.phoneNumber);
    if (!this.isRisky(digits) && !this.isRisky(nationalDigits)) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Risky phone pattern",
        this.config.weights.riskyPhonePattern,
        input.phoneNumber
      )
    );
  }

  private isRisky(digits: string): boolean {
    if (digits.length === 0) {
      return false;
    }

    const repeatedDigits = digits.split("").every((digit) => digit === digits[0]);
    const premiumPrefix = this.config.premiumPhonePrefixes.some((prefix) =>
      digits.startsWith(prefix)
    );
    return repeatedDigits || premiumPrefix;
  }
}
