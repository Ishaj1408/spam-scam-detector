import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { DetectionService } from "../services/DetectionService";
import { ConsolePrompt } from "./ConsolePrompt";

export class DetectionScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly detectionService: DetectionService
  ) {}

  public async runCheck(inputType: InputType): Promise<void> {
    const input = await this.readInput(inputType);
    const result = this.detectionService.detect(input);
    this.printResult(result);
  }

  public async runSelectedCheck(): Promise<void> {
    console.log("1. Email");
    console.log("2. Message");
    console.log("3. Phone");
    console.log("4. URL");
    console.log("5. Payment ID");
    const choice = (await this.prompt.ask("Enter check type: ")).trim();
    const inputType = this.toInputType(choice);
    if (!inputType) {
      console.log("Please enter a valid check type.");
      return;
    }

    await this.runCheck(inputType);
  }

  private async readInput(inputType: InputType): Promise<CheckInput> {
    if (inputType === InputType.Email) {
      const sender = await this.prompt.ask("Enter Sender: ");
      const subject = await this.prompt.ask("Enter Subject: ");
      const body = await this.prompt.ask("Enter Body: ");
      const attachments = await this.prompt.ask(
        "Enter attachment names separated by commas: "
      );
      return new CheckInput(
        InputType.Email,
        sender,
        subject,
        body,
        this.splitAttachments(attachments)
      );
    }

    if (inputType === InputType.Message) {
      const body = await this.prompt.ask("Enter Message: ");
      return new CheckInput(InputType.Message, "", "", body);
    }

    if (inputType === InputType.Phone) {
      const phoneNumber = await this.prompt.ask("Enter Number: ");
      return new CheckInput(InputType.Phone, "", "", "", [], phoneNumber);
    }

    if (inputType === InputType.Url) {
      const url = await this.prompt.ask("Enter URL: ");
      return new CheckInput(InputType.Url, "", "", "", [], "", url);
    }

    const paymentId = await this.prompt.ask("Enter Payment ID: ");
    return new CheckInput(InputType.PaymentId, "", "", "", [], "", "", paymentId);
  }

  private printResult(result: DetectionResult): void {
    console.log("Analyzing...");
    console.log(`Risk Score : ${result.score} / 100`);
    console.log(`Verdict    : ${result.verdict}`);
    console.log("Triggered Rules:");
    if (result.triggeredRules.length === 0) {
      console.log("None");
    }
    for (const rule of result.triggeredRules) {
      const detail =
        rule.detail !== "" && rule.detail !== rule.ruleName
          ? ` (${rule.detail})`
          : "";
      console.log(`[+${rule.points}] ${rule.ruleName}${detail}`);
    }
    console.log(result.summary);
  }

  private splitAttachments(value: string): string[] {
    return value
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");
  }

  private toInputType(choice: string): InputType | undefined {
    if (choice === "1") return InputType.Email;
    if (choice === "2") return InputType.Message;
    if (choice === "3") return InputType.Phone;
    if (choice === "4") return InputType.Url;
    if (choice === "5") return InputType.PaymentId;
    return undefined;
  }
}
