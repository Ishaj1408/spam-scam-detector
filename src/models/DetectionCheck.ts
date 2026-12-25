import { InputType } from "./InputType";
import { ScamCategory } from "./ScamCategory";
import { Verdict } from "./Verdict";

export class DetectionCheck {
  public constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly inputType: InputType,
    public readonly sourceValue: string,
    public readonly domain: string,
    public readonly score: number,
    public readonly verdict: Verdict,
    public readonly category: ScamCategory,
    public readonly createdAt: string
  ) {}
}
