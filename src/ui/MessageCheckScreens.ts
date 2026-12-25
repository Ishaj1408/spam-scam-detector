import { MessageCheckRequest } from "../models/MessageCheckRequest";
import { MessageCheckService } from "../services/MessageCheckService";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class MessageCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly messageCheckService: MessageCheckService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkMessage(): Promise<void> {
    console.log("--- Check Message ---");
    const body = await this.readRequiredMessage();
    if (body === "") {
      return;
    }

    const result = this.messageCheckService.check(new MessageCheckRequest(body));
    this.resultPrinter.print(result);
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
