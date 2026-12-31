import { AiProviderName } from "../config/AppConfig";

export class AiRuntimeSettings {
  public constructor(
    public provider: AiProviderName,
    public geminiModel: string,
    public groqModel: string,
    public timeoutMs: number
  ) {}
}

export class RuleSummary {
  public constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly enabled: boolean,
    public readonly weight: number
  ) {}
}
