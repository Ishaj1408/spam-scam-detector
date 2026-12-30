import { UrlCheckRequest } from "../models/UrlCheckRequest";
import { UrlCheckService } from "../services/UrlCheckService";
import { isValidUrlFormat } from "../utils/UrlValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class UrlCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly urlCheckService: UrlCheckService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkUrl(): Promise<void> {
    console.log("--- Check URL ---");
    const url = await this.readValidUrl();
    if (url === "") {
      return;
    }

    const result = this.urlCheckService.check(new UrlCheckRequest(url));
    this.resultPrinter.print(result);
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
