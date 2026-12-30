import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { findLookalikeMatch } from "../../utils/LookalikeMatcher";
import { extractEmailDomain, extractUrlHost } from "../../utils/TextExtractors";

export class LookalikeDomainRule implements IDetectionRule {
  public readonly id = "lookalike-domain";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Email || inputType === InputType.Url;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const domain =
      input.inputType === InputType.Email
        ? extractEmailDomain(input.sender)
        : extractUrlHost(input.url);

    const match =
      domain === ""
        ? undefined
        : findLookalikeMatch(domain, this.config.knownBrands);
    if (!match) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Look-alike domain",
        this.config.weights.lookalikeDomain,
        `${match.part} vs ${match.brand}`
      )
    );
  }
}
