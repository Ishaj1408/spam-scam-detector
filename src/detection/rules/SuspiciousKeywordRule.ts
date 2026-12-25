import { IDetectionRule } from "../IDetectionRule";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { containsKeyword } from "../../utils/TextExtractors";

export class SuspiciousKeywordRule implements IDetectionRule {
  public constructor(
    public readonly id: string,
    private readonly ruleName: string,
    private readonly keywords: string[],
    private readonly points: number,
    private readonly inputTypes: InputType[]
  ) {}

  public appliesTo(inputType: InputType): boolean {
    return this.inputTypes.includes(inputType);
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    if (!containsKeyword(this.searchText(input), this.keywords)) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(this.id, this.ruleName, this.points, this.ruleName)
    );
  }

  private searchText(input: CheckInput): string {
    if (input.inputType === InputType.Email) {
      return `${input.subject} ${input.body}`;
    }

    return input.combinedText();
  }
}
