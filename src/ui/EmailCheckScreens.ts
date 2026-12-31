import { CheckOutcome } from "../models/CheckOutcome";
import { EmailCheckRequest } from "../models/EmailCheckRequest";
import { CheckHistoryService } from "../services/CheckHistoryService";
import { EmailCheckService } from "../services/EmailCheckService";
import { ExplanationService } from "../services/ExplanationService";
import { isValidEmail } from "../utils/AuthValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class EmailCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly emailCheckService: EmailCheckService,
    private readonly explanationService: ExplanationService,
    private readonly checkHistory: CheckHistoryService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkEmail(): Promise<void> {
    console.log("--- Check Email ---");
    const request = await this.readRequest();
    if (!request) {
      return;
    }

    const result = this.emailCheckService.check(request);
    this.printExtractedLinks(this.emailCheckService.extractLinks(request));
    const input = this.emailCheckService.toCheckInput(request);
    const analysis = await this.explanationService.explainCheck(input, result);
    this.checkHistory.record(input, result, analysis);
    this.resultPrinter.print(new CheckOutcome(result, analysis));
  }

  private printExtractedLinks(links: string[]): void {
    console.log("Extracted links:");
    if (links.length === 0) {
      console.log("None");
      return;
    }

    for (const link of links) {
      console.log(link);
    }
  }

  private async readRequest(): Promise<EmailCheckRequest | undefined> {
    const sender = await this.readValidSender();
    if (sender === "") {
      return undefined;
    }

    const subject = await this.prompt.ask("Enter Subject: ");
    if (this.prompt.hasEnded()) {
      return undefined;
    }

    const body = await this.readRequiredBody();
    if (body === "") {
      return undefined;
    }

    const attachments = await this.prompt.ask(
      "Enter attachment names separated by commas: "
    );
    if (this.prompt.hasEnded()) {
      return undefined;
    }

    return new EmailCheckRequest(
      sender,
      subject,
      body,
      this.splitAttachments(attachments)
    );
  }

  private async readValidSender(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const sender = (await this.prompt.ask("Enter Sender: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (isValidEmail(sender)) {
        return sender;
      }

      console.log("Sender must be a valid email address.");
    }

    return "";
  }

  private async readRequiredBody(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const body = await this.prompt.ask("Enter Body: ");
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (body.trim() !== "") {
        return body;
      }

      console.log("Email body is required.");
    }

    return "";
  }

  private splitAttachments(value: string): string[] {
    return value
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");
  }
}
