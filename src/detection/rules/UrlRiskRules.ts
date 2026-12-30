import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { extractUrlHost, extractUrls } from "../../utils/TextExtractors";

abstract class UrlRule implements IDetectionRule {
  public abstract readonly id: string;

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Url || inputType === InputType.Email;
  }

  public abstract evaluate(input: CheckInput): LookupResult<RuleHit>;

  protected urlsOf(input: CheckInput): string[] {
    if (input.inputType === InputType.Url) {
      return input.url.trim() === "" ? [] : [input.url];
    }

    return extractUrls(`${input.subject} ${input.body}`);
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
    for (const url of this.urlsOf(input)) {
      const host = this.hostOf(url);
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
        return LookupResult.hit(
          new RuleHit(this.id, "IP-based URL", this.config.weights.ipBasedUrl, host)
        );
      }
    }

    return LookupResult.miss();
  }
}

export class SuspiciousTldRule extends UrlRule {
  public readonly id = "suspicious-tld";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    for (const url of this.urlsOf(input)) {
      const host = this.hostOf(url);
      const tld = host.split(".").pop() ?? "";
      if (this.config.suspiciousTlds.includes(tld)) {
        return LookupResult.hit(
          new RuleHit(this.id, "Suspicious TLD", this.config.weights.suspiciousTld, tld)
        );
      }
    }

    return LookupResult.miss();
  }
}

export class InsecureHttpRule extends UrlRule {
  public readonly id = "insecure-http";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    for (const url of this.urlsOf(input)) {
      if (url.toLowerCase().startsWith("http://")) {
        return LookupResult.hit(
          new RuleHit(
            this.id,
            "Insecure HTTP URL",
            this.config.weights.insecureHttp,
            url
          )
        );
      }
    }

    return LookupResult.miss();
  }
}

export class ExcessiveSubdomainRule extends UrlRule {
  public readonly id = "excessive-subdomains";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    for (const url of this.urlsOf(input)) {
      const host = this.hostOf(url);
      const subdomainCount = Math.max(host.split(".").length - 2, 0);
      if (subdomainCount > this.config.maxSubdomains) {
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

    return LookupResult.miss();
  }
}
