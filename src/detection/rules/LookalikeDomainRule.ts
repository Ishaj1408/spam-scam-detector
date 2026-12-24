import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import {
  findLookalikeMatch,
  LookalikeMatch,
} from "../../utils/LookalikeMatcher";
import {
  extractEmailDomain,
  extractUrlHost,
  urlsFromInput,
} from "../../utils/TextExtractors";

export class LookalikeDomainRule implements IDetectionRule {
  public readonly id = "lookalike-domain";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return (
      inputType === InputType.Email ||
      inputType === InputType.Url ||
      inputType === InputType.Message
    );
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const match = this.findMatch(input);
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

  private findMatch(input: CheckInput): LookalikeMatch | undefined {
    for (const domain of this.domainsOf(input)) {
      const match = findLookalikeMatch(domain, this.config.knownBrands);
      if (match) {
        return match;
      }
    }

    return undefined;
  }

  private domainsOf(input: CheckInput): string[] {
    if (input.inputType === InputType.Email) {
      return [extractEmailDomain(input.sender)].filter((domain) => domain !== "");
    }

    return urlsFromInput(input)
      .map((url) => extractUrlHost(url))
      .filter((domain) => domain !== "");
  }
}
