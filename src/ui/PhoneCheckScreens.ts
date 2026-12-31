import { CheckOutcome } from "../models/CheckOutcome";
import { PhoneCheckRequest } from "../models/PhoneCheckRequest";
import { CheckHistoryService } from "../services/CheckHistoryService";
import { ExplanationService } from "../services/ExplanationService";
import { PhoneCheckService } from "../services/PhoneCheckService";
import { isValidPhoneFormat } from "../utils/PhoneValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class PhoneCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly phoneCheckService: PhoneCheckService,
    private readonly explanationService: ExplanationService,
    private readonly checkHistory: CheckHistoryService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkNumber(): Promise<void> {
    console.log("--- Check Number ---");
    const phoneNumber = await this.readValidNumber();
    if (phoneNumber === "") {
      return;
    }

    const request = new PhoneCheckRequest(phoneNumber);
    const result = this.phoneCheckService.check(request);
    const input = this.phoneCheckService.toCheckInput(request);
    const analysis = await this.explanationService.explainCheck(input, result);
    this.checkHistory.record(input, result, analysis);
    this.resultPrinter.print(new CheckOutcome(result, analysis));
  }

  private async readValidNumber(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const phoneNumber = (await this.prompt.ask("Enter Number: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (isValidPhoneFormat(phoneNumber)) {
        return phoneNumber;
      }

      console.log(
        "Number must contain 10 to 15 digits and may include +, spaces, or hyphens."
      );
    }

    return "";
  }
}
