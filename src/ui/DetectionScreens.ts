import { InputType } from "../models/InputType";
import { ConsolePrompt } from "./ConsolePrompt";
import { EmailCheckScreens } from "./EmailCheckScreens";
import { MessageCheckScreens } from "./MessageCheckScreens";
import { PaymentIdCheckScreens } from "./PaymentIdCheckScreens";
import { PhoneCheckScreens } from "./PhoneCheckScreens";
import { UrlCheckScreens } from "./UrlCheckScreens";

export class DetectionScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly emailCheckScreens: EmailCheckScreens,
    private readonly messageCheckScreens: MessageCheckScreens,
    private readonly phoneCheckScreens: PhoneCheckScreens,
    private readonly urlCheckScreens: UrlCheckScreens,
    private readonly paymentIdCheckScreens: PaymentIdCheckScreens
  ) {}

  public async runCheck(inputType: InputType): Promise<void> {
    if (inputType === InputType.Email) {
      await this.emailCheckScreens.checkEmail();
      return;
    }

    if (inputType === InputType.Message) {
      await this.messageCheckScreens.checkMessage();
      return;
    }

    if (inputType === InputType.Phone) {
      await this.phoneCheckScreens.checkNumber();
      return;
    }

    if (inputType === InputType.Url) {
      await this.urlCheckScreens.checkUrl();
      return;
    }

    await this.paymentIdCheckScreens.checkPaymentId();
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

  private toInputType(choice: string): InputType | undefined {
    if (choice === "1") return InputType.Email;
    if (choice === "2") return InputType.Message;
    if (choice === "3") return InputType.Phone;
    if (choice === "4") return InputType.Url;
    if (choice === "5") return InputType.PaymentId;
    return undefined;
  }
}
