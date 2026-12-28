import { DetectionEngine } from "../detection/DetectionEngine";
import { DetectorFactory } from "../detection/DetectorFactory";
import { ReportCountLookup } from "../detection/ReportCountLookup";
import { RuleConfig } from "../detection/RuleConfig";
import { SourceLookup } from "../detection/SourceLookup";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { RuleHit } from "../models/RuleHit";
import { SourceMatchStatus } from "../models/SourceMatchStatus";
import { SourceType } from "../models/SourceType";
import { Verdict } from "../models/Verdict";
import { extractEmailDomain, extractUrlHost } from "../utils/TextExtractors";
import { NotificationService } from "./NotificationService";

export class DetectionService {
  private readonly factory: DetectorFactory;

  public constructor(
    private readonly config: RuleConfig,
    private readonly sourceLookup: SourceLookup,
    reportCounts: ReportCountLookup,
    private readonly notifications?: NotificationService
  ) {
    this.factory = new DetectorFactory(config, sourceLookup, reportCounts);
  }

  public detect(input: CheckInput): DetectionResult {
    const result = this.evaluate(input);
    try {
      this.notifications?.notifyHighRisk(result);
    } catch {
      // A completed check result is returned even if notification delivery fails.
    }
    return result;
  }

  private evaluate(input: CheckInput): DetectionResult {
    if (this.isWhitelisted(input)) {
      return new DetectionResult(
        0,
        Verdict.Safe,
        [
          new RuleHit(
            "whitelisted-source",
            "Whitelisted source",
            0,
            "Trusted source"
          ),
        ],
        "Source is whitelisted and treated as trusted."
      );
    }

    const rules = this.factory.createRules(input.inputType);
    return new DetectionEngine(rules, this.config.thresholds).evaluate(input);
  }

  private isWhitelisted(input: CheckInput): boolean {
    return this.whitelistCandidates(input).some(
      (source) =>
        this.sourceLookup.checkSource(source.sourceType, source.value) ===
        SourceMatchStatus.Whitelisted
    );
  }

  private whitelistCandidates(
    input: CheckInput
  ): Array<{ sourceType: SourceType; value: string }> {
    const candidates = this.primarySources(input);
    if (input.inputType === InputType.Email) {
      const domain = extractEmailDomain(input.sender);
      if (domain !== "") {
        candidates.push({ sourceType: SourceType.Domain, value: domain });
      }
    }

    if (input.inputType === InputType.Url) {
      const domain = extractUrlHost(input.url);
      if (domain !== "") {
        candidates.push({ sourceType: SourceType.Domain, value: domain });
      }
    }

    return candidates;
  }

  private primarySources(
    input: CheckInput
  ): Array<{ sourceType: SourceType; value: string }> {
    if (input.inputType === InputType.Email && input.sender.trim() !== "") {
      return [{ sourceType: SourceType.Email, value: input.sender }];
    }
    if (input.inputType === InputType.Phone && input.phoneNumber.trim() !== "") {
      return [{ sourceType: SourceType.Phone, value: input.phoneNumber }];
    }
    if (input.inputType === InputType.Url && input.url.trim() !== "") {
      return [{ sourceType: SourceType.Url, value: input.url }];
    }
    if (input.inputType === InputType.PaymentId && input.paymentId.trim() !== "") {
      return [{ sourceType: SourceType.PaymentId, value: input.paymentId }];
    }

    return [];
  }
}
