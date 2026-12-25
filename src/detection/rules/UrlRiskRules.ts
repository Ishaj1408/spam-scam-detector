import { IDetectionRule } from "../IDetectionRule";
import { RuleConfig } from "../RuleConfig";
import { CheckInput } from "../../models/CheckInput";
import { InputType } from "../../models/InputType";
import { LookupResult } from "../../models/LookupResult";
import { RuleHit } from "../../models/RuleHit";
import { extractUrlHost } from "../../utils/TextExtractors";

abstract class UrlRule implements IDetectionRule {
  public abstract readonly id: string;

  public appliesTo(inputType: InputType): boolean {
    return inputType === InputType.Url;
  }

  public abstract evaluate(input: CheckInput): LookupResult<RuleHit>;

  protected hostOf(input: CheckInput): string {
    return extractUrlHost(input.url);
  }
}

export class IpBasedUrlRule extends UrlRule {
  public readonly id = "ip-based-url";

  public constructor(private readonly config: RuleConfig) {
    super();
  }

  public evaluate(input: CheckInput): LookupResult<RuleHit> {
    const host = this.hostOf(input);
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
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
    const host = this.hostOf(input);
    const tld = host.split(".").pop() ?? "";
    if (!this.config.suspiciousTlds.includes(tld)) {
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
    if (!input.url.toLowerCase().startsWith("http://")) {
      return LookupResult.miss();
    }

    return LookupResult.hit(
      new RuleHit(
        this.id,
        "Insecure HTTP URL",
        this.config.weights.insecureHttp,
        input.url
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
    const host = this.hostOf(input);
    const subdomainCount = Math.max(host.split(".").length - 2, 0);
    if (subdomainCount <= this.config.maxSubdomains) {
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
