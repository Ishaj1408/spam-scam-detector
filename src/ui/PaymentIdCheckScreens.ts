import { PaymentIdCheckRequest } from "../models/PaymentIdCheckRequest";
import { PaymentIdCheckService } from "../services/PaymentIdCheckService";
import { isValidPaymentIdFormat } from "../utils/PaymentIdValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class PaymentIdCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly paymentIdCheckService: PaymentIdCheckService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkPaymentId(): Promise<void> {
    console.log("--- Check Payment ID ---");
    const paymentId = await this.readValidPaymentId();
    if (paymentId === "") {
      return;
    }

    const result = this.paymentIdCheckService.check(
      new PaymentIdCheckRequest(paymentId)
    );
    this.resultPrinter.print(result);
  }

  private async readValidPaymentId(): Promise<string> {
    while (!this.prompt.hasEnded()) {
      const paymentId = (await this.prompt.ask("Enter Payment ID: ")).trim();
      if (this.prompt.hasEnded()) {
        return "";
      }
      if (isValidPaymentIdFormat(paymentId)) {
        return paymentId;
      }

      console.log(
        "Payment ID must look like name@bank, using letters, numbers, dots, hyphens, or underscores."
      );
    }

    return "";
  }
}
