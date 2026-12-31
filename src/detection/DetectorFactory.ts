import { InputType } from "../models/InputType";
import { IDetectionRule } from "./IDetectionRule";
import { RuleConfig } from "./RuleConfig";
import { ReportCountLookup } from "./ReportCountLookup";
import { SourceLookup } from "./SourceLookup";
import { AttachmentRiskRule } from "./rules/AttachmentRiskRule";
import { BlacklistedSourceRule } from "./rules/BlacklistedSourceRule";
import { InvalidPhoneRule } from "./rules/InvalidPhoneRule";
import { ReportBurstRule } from "./rules/ReportBurstRule";
import { ReportedSourceRule } from "./rules/ReportedSourceRule";
import { RiskyPhonePatternRule } from "./rules/RiskyPhonePatternRule";
import { UnusualCountryCodeRule } from "./rules/UnusualCountryCodeRule";
import { LookalikeDomainRule } from "./rules/LookalikeDomainRule";
import { PaymentIdPatternRule } from "./rules/PaymentIdPatternRule";
import { ShortenedUrlRule } from "./rules/ShortenedUrlRule";
import { SuspiciousKeywordRule } from "./rules/SuspiciousKeywordRule";
import {
  ExcessiveSubdomainRule,
  InsecureHttpRule,
  IpBasedUrlRule,
  SuspiciousTldRule,
} from "./rules/UrlRiskRules";

export class DetectorFactory {
  public constructor(
    private readonly config: RuleConfig,
    private readonly sourceLookup: SourceLookup,
    private readonly reportCounts: ReportCountLookup
  ) {}

  public createRules(inputType: InputType): IDetectionRule[] {
    return this.createAllRules().filter(
      (rule) =>
        rule.appliesTo(inputType) && this.config.enabledRules[rule.id] !== false
    );
  }

  private createAllRules(): IDetectionRule[] {
    return [
      new BlacklistedSourceRule(this.sourceLookup, this.config),
      new LookalikeDomainRule(this.config),
      new ShortenedUrlRule(this.config),
      new AttachmentRiskRule(this.config),
      new InvalidPhoneRule(this.config),
      new ReportedSourceRule(this.reportCounts, this.config),
      new ReportBurstRule(this.reportCounts, this.config),
      new UnusualCountryCodeRule(this.config),
      new RiskyPhonePatternRule(this.config),
      new PaymentIdPatternRule(this.config),
      new IpBasedUrlRule(this.config),
      new SuspiciousTldRule(this.config),
      new InsecureHttpRule(this.config),
      new ExcessiveSubdomainRule(this.config),
      new SuspiciousKeywordRule(
        "urgency-language",
        "Urgency language",
        this.config.keywords.urgency,
        this.config.weights.urgencyLanguage,
        [InputType.Email, InputType.Message]
      ),
      new SuspiciousKeywordRule(
        "threat-language",
        "Account threat wording",
        this.config.keywords.threat,
        this.config.weights.threatLanguage,
        [InputType.Email, InputType.Message]
      ),
      new SuspiciousKeywordRule(
        "lottery-language",
        "Lottery or prize language",
        this.config.keywords.lottery,
        this.config.weights.lotteryLanguage,
        [InputType.Email, InputType.Message]
      ),
      new SuspiciousKeywordRule(
        "otp-request",
        "OTP or PIN request",
        this.config.keywords.otp,
        this.config.weights.otpRequest,
        [InputType.Email, InputType.Message]
      ),
      new SuspiciousKeywordRule(
        "impersonation",
        "Bank or courier impersonation",
        this.config.keywords.impersonation,
        this.config.weights.impersonation,
        [InputType.Email, InputType.Message]
      ),
    ];
  }
}
