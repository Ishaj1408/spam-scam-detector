import { CheckOutcome } from "../models/CheckOutcome";
import { MessageCheckRequest } from "../models/MessageCheckRequest";
import { ExplanationService } from "../services/ExplanationService";
import { MessageCheckService } from "../services/MessageCheckService";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class MessageCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly messageCheckService: MessageCheckService,
    private readonly explanationService: ExplanationService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkMessage(): Promise<void> {
    console.log("--- Check Message ---");
    const body = await this.readRequiredMessage();
    if (body === "") {
      return;
    }

    const request = new MessageCheckRequest(body);
    const result = this.messageCheckService.check(request);
    const analysis = await this.explanationService.explainCheck(
      this.messageCheckService.toCheckInput(request),
      result
    );
    this.resultPrinter.print(new CheckOutcome(result, analysis));
  }

  private async readRequiredMessage(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const body = await this.prompt.ask("Enter Message: ");
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (body.trim() !== "") {
        return body;
      }

      console.log("Message text is required.");
    }

    return "";
  }
}
