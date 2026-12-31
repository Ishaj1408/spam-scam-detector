import { AppConfig } from "../config/AppConfig";
import { FetchHttpClient } from "./FetchHttpClient";
import { GeminiAdapter } from "./GeminiAdapter";
import { GroqAdapter } from "./GroqAdapter";
import { HttpClient } from "./HttpClient";
import { IAIService } from "./IAIService";

export class AiServiceFactory {
  public constructor(private readonly httpClient: HttpClient = new FetchHttpClient()) {}

  public create(config: AppConfig): IAIService {
    if (config.aiProvider === "groq") {
      return new GroqAdapter(
        this.httpClient,
        config.groqApiKey,
        config.groqModel,
        config.aiTimeoutMs
      );
    }

    return new GeminiAdapter(
      this.httpClient,
      config.geminiApiKey,
      config.geminiModel,
      config.aiTimeoutMs
    );
  }
}
