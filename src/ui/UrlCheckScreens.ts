import { CheckOutcome } from "../models/CheckOutcome";
import { UrlCheckRequest } from "../models/UrlCheckRequest";
import { CheckHistoryService } from "../services/CheckHistoryService";
import { ExplanationService } from "../services/ExplanationService";
import { UrlCheckService } from "../services/UrlCheckService";
import { isValidUrlFormat } from "../utils/UrlValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class UrlCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly urlCheckService: UrlCheckService,
    private readonly explanationService: ExplanationService,
    private readonly checkHistory: CheckHistoryService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkUrl(): Promise<void> {
    console.log("--- Check URL ---");
    const url = await this.readValidUrl();
    if (url === "") {
      return;
    }

    const request = new UrlCheckRequest(url);
    const result = this.urlCheckService.check(request);
    const input = this.urlCheckService.toCheckInput(request);
    const analysis = await this.explanationService.explainCheck(input, result);
    this.checkHistory.record(input, result, analysis);
    this.resultPrinter.print(new CheckOutcome(result, analysis));
  }

  private async readValidUrl(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const url = (await this.prompt.ask("Enter URL: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (isValidUrlFormat(url)) {
        return url;
      }

      console.log(
        "URL must start with http:// or https:// and include a valid domain or IP address."
      );
    }

    return "";
  }
}
