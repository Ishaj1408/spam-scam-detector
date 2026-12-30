import { SourceLookup } from "../SourceLookup";
import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { SourceMatchStatus } from "../../models/SourceMatchStatus";
import { SourceType } from "../../models/SourceType";
import {
  extractEmailDomain,
  extractPhoneNumbers,
  extractUrlHost,
  extractUrls,
  hostAndParentDomains,
} from "../../utils/TextExtractors";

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
        this.ruleName(input),
        this.config.weights.blacklistedSource,
        match
      )
    );
  }

  private findBlacklistedValue(input: CheckInput): string {
    if (input.inputType === InputType.Email) {
      const senderMatch =
        this.match(SourceType.Email, input.sender) ||
        this.match(SourceType.Domain, extractEmailDomain(input.sender));
      if (senderMatch !== "") {
        return senderMatch;
      }

      for (const url of extractUrls(`${input.subject} ${input.body}`)) {
        const urlMatch =
          this.match(SourceType.Url, url) ||
          this.matchHostDomains(extractUrlHost(url));
        if (urlMatch !== "") {
          return urlMatch;
        }
      }

      return "";
    }
    if (input.inputType === InputType.Phone) {
      return this.match(SourceType.Phone, input.phoneNumber);
    }
    if (input.inputType === InputType.Url) {
      return (
        this.match(SourceType.Url, input.url) ||
        this.matchHostDomains(extractUrlHost(input.url))
      );
    }
    if (input.inputType === InputType.PaymentId) {
      return this.match(SourceType.PaymentId, input.paymentId);
    }
    if (input.inputType === InputType.Message) {
      return this.findBlacklistedMessageSource(input.body);
    }
    return "";
  }

  private findBlacklistedMessageSource(body: string): string {
    for (const phoneNumber of extractPhoneNumbers(body)) {
      const phoneMatch = this.match(SourceType.Phone, phoneNumber);
      if (phoneMatch !== "") {
        return phoneMatch;
      }
    }

    for (const url of extractUrls(body)) {
      const urlMatch = this.match(SourceType.Url, url);
      if (urlMatch !== "") {
        return urlMatch;
      }

      const domainMatch = this.matchHostDomains(extractUrlHost(url));
      if (domainMatch !== "") {
        return domainMatch;
      }
    }

    return "";
  }

  private ruleName(input: CheckInput): string {
    if (input.inputType === InputType.Phone) {
      return "Blacklisted number";
    }
    if (input.inputType === InputType.Url) {
      return "Blacklisted URL";
    }
    if (input.inputType === InputType.PaymentId) {
      return "Blacklisted payment ID";
    }

    return "Blacklisted source";
  }

  private matchHostDomains(host: string): string {
    for (const domain of hostAndParentDomains(host)) {
      const domainMatch = this.match(SourceType.Domain, domain);
      if (domainMatch !== "") {
        return domainMatch;
      }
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
