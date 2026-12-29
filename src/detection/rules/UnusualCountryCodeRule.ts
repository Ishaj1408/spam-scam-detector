import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { countryCodeOf } from "../../utils/PhoneValidators";
import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";

export class UnusualCountryCodeRule implements IDetectionRule {
  public readonly id = "unusual-country-code";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Phone;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const countryCode = countryCodeOf(input.phoneNumber);
    if (countryCode === "" || this.config.allowedCountryCodes.includes(countryCode)) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Unusual country code",
        this.config.weights.unusualCountryCode,
        input.phoneNumber
      )
    );
  }
}
