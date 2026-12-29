import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { extractUrlHost, urlsFromInput } from "../../utils/TextExtractors";

abstract class UrlRule implements IDetectionRule {
  public abstract readonly id: string;

  public appliesTo(inputType: InputType): boolean {
    return (
      inputType === InputType.Url ||
      inputType === InputType.Email ||
      inputType === InputType.Message
    );
  }

  public abstract evaluate(input: CheckInput): LookupResult<RuleHit>;

  protected urlsOf(input: CheckInput): string[] {
    return urlsFromInput(input);
  }

  protected hostOf(url: string): string {
    return extractUrlHost(url);
  }
}

export class IpBasedUrlRule extends UrlRule {
  public readonly id = "ip-based-url";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const host = this.urlsOf(input)
      .map((url) => this.hostOf(url))
      .find((value) => /^\d{1,3}(\.\d{1,3}){3}$/.test(value));
    if (!host) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(this.id, "IP-based URL", this.config.weights.ipBasedUrl, host)
    );
  }
}

export class SuspiciousTldRule extends UrlRule {
  public readonly id = "suspicious-tld";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const tld = this.urlsOf(input)
      .map((url) => this.hostOf(url).split(".").pop() ?? "")
      .find((value) => this.config.suspiciousTlds.includes(value));
    if (!tld) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(this.id, "Suspicious TLD", this.config.weights.suspiciousTld, tld)
    );
  }
}

export class InsecureHttpRule extends UrlRule {
  public readonly id = "insecure-http";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const insecureUrl = this.urlsOf(input).find((url) =>
      url.toLowerCase().startsWith("http://")
    );
    if (!insecureUrl) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Insecure HTTP URL",
        this.config.weights.insecureHttp,
        insecureUrl
      )
    );
  }
}

export class ExcessiveSubdomainRule extends UrlRule {
  public readonly id = "excessive-subdomains";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const host = this.urlsOf(input)
      .map((url) => this.hostOf(url))
      .find((value) => Math.max(value.split(".").length - 2, 0) > this.config.maxSubdomains);
    if (!host) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Excessive subdomains",
        this.config.weights.excessiveSubdomains,
        host
      )
    );
  }
}
