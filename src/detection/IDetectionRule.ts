import { CheckInput } from "../models/CheckInput";
import { InputType } from "../models/InputType";
import { RuleHit } from "../models/RuleHit";
import { LookupResult } from "../models/LookupResult";

export interface IDetectionRule {
  readonly id: string;
  appliesTo(inputType: InputType): boolean;
  evaluate(input: CheckInput): LookupResult<RuleHit>;
}
