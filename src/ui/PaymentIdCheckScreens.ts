import { CheckOutcome } from "../models/CheckOutcome";
import { PaymentIdCheckRequest } from "../models/PaymentIdCheckRequest";
import { CheckHistoryService } from "../services/CheckHistoryService";
import { ExplanationService } from "../services/ExplanationService";
import { PaymentIdCheckService } from "../services/PaymentIdCheckService";
import { isValidPaymentIdFormat } from "../utils/PaymentIdValidators";
import { ConsolePrompt } from "./ConsolePrompt";
import { ResultPrinter } from "./ResultPrinter";

export class PaymentIdCheckScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly paymentIdCheckService: PaymentIdCheckService,
    private readonly explanationService: ExplanationService,
    private readonly checkHistory: CheckHistoryService,
    private readonly resultPrinter: ResultPrinter = new ResultPrinter()
  ) {}

  public async checkPaymentId(): Promise<void> {
    console.log("--- Check Payment ID ---");
    const paymentId = await this.readValidPaymentId();
    if (paymentId === "") {
      return;
    }

    const request = new PaymentIdCheckRequest(paymentId);
    const result = this.paymentIdCheckService.check(request);
    const input = this.paymentIdCheckService.toCheckInput(request);
    const analysis = await this.explanationService.explainCheck(input, result);
    this.checkHistory.record(input, result, analysis);
    this.resultPrinter.print(new CheckOutcome(result, analysis));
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
