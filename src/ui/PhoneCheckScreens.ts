import { PhoneCheckRequest } from "../models/PhoneCheckRequest";
import { PhoneCheckService } from "../services/PhoneCheckService";
import { isValidPhoneFormat } from "../utils/PhoneValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class PhoneCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly phoneCheckService: PhoneCheckService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkNumber(): Promise<void> {
    console.log("--- Check Number ---");
    const phoneNumber = await this.readValidNumber();
    if (phoneNumber === "") {
      return;
    }

    const result = this.phoneCheckService.check(new PhoneCheckRequest(phoneNumber));
    this.resultPrinter.print(result);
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
