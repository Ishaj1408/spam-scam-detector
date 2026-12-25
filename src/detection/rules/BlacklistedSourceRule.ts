import { SourceLookup } from "../SourceLookup";
import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { SourceMatchStatus } from "../../models/SourceMatchStatus";
import { SourceType } from "../../models/SourceType";
import { extractEmailDomain } from "../../utils/TextExtractors";

export class BlacklistedSourceRule implements IDetectionRule {
  public readonly id = "blacklisted-source";

  public constructor(
    private readonly sourceLookup: SourceLookup,
    private readonly config: RuleConfig
  ) {}

  public appliesTo(_inputType: InputType): boolean {
    return true;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const match = this.findBlacklistedValue(input);
    if (match === "") {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Blacklisted source",
        this.config.weights.blacklistedSource,
        match
      )
    );
  }

  private findBlacklistedValue(input: CheckInput): string {
    if (input.inputType === InputType.Email) {
      return this.match(SourceType.Email, input.sender) ||
        this.match(SourceType.Domain, extractEmailDomain(input.sender));
    }
    if (input.inputType === InputType.Phone) {
      return this.match(SourceType.Phone, input.phoneNumber);
    }
    if (input.inputType === InputType.Url) {
      return this.match(SourceType.Url, input.url);
    }
    if (input.inputType === InputType.PaymentId) {
      return this.match(SourceType.PaymentId, input.paymentId);
    }
    return "";
  }

  private match(sourceType: SourceType, value: string): string {
    if (value.trim() === "") {
      return "";
    }

    return this.sourceLookup.checkSource(sourceType, value) ===
      SourceMatchStatus.Blacklisted
      ? value
      : "";
  }
}
