import { AppError } from "../errors/AppError";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { PaymentIdCheckRequest } from "../models/PaymentIdCheckRequest";
import { isValidPaymentIdFormat } from "../utils/PaymentIdValidators";
import { DetectionService } from "./DetectionService";
import { SessionService } from "./SessionService";

export class PaymentIdCheckService {
  public constructor(
    private readonly detectionService: DetectionService,
    private readonly sessions: SessionService
  ) {}

  public check(request: PaymentIdCheckRequest): DetectionResult {
    this.sessions.requireUser();
    this.assertValidRequest(request);

    return this.detectionService.detect(this.toCheckInput(request));
  }

  public toCheckInput(request: PaymentIdCheckRequest): CheckInput {
    return new CheckInput(
      InputType.PaymentId,
      "",
      "",
      "",
      [],
      "",
      "",
      request.paymentId.trim()
    );
  }

  private assertValidRequest(request: PaymentIdCheckRequest): void {
    if (!isValidPaymentIdFormat(request.paymentId)) {
      throw new AppError(
        "Payment ID must look like name@bank, using letters, numbers, dots, hyphens, or underscores."
      );
    }
  }
}
