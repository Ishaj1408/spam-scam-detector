import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";

export class AttachmentRiskRule implements IDetectionRule {
  public readonly id = "attachment-risk";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Email;
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const riskyAttachment = input.attachmentNames.find((fileName) =>
      this.config.riskyExtensions.some((extension) =>
        fileName.toLowerCase().endsWith(extension)
      )
    );

    if (!riskyAttachment) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Risky attachment",
        this.config.weights.riskyAttachment,
        riskyAttachment
      )
    );
  }
}
