import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { extractUrlHost, extractUrls } from "../../utils/TextExtractors";

export class ShortenedUrlRule implements IDetectionRule {
  public readonly id = "shortened-url";

  public constructor(private readonly config: RuleConfig) {}

  public appliesTo(inputType: InputType): boolean {
    return (
      inputType === InputType.Email ||
      inputType === InputType.Message ||
      inputType === InputType.Url
    );
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const urls =
      input.inputType === InputType.Url
        ? [input.url]
        : extractUrls(`${input.subject} ${input.body}`);
    const shortenedUrl = urls.find((url) =>
      this.config.urlShorteners.includes(extractUrlHost(url))
    );

    if (!shortenedUrl) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Shortened URL detected",
        this.config.weights.shortenedUrl,
        shortenedUrl
      )
    );
  }
}
