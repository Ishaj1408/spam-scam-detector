import { AppError } from "../errors/AppError";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { PhoneCheckRequest } from "../models/PhoneCheckRequest";
import { isValidPhoneFormat } from "../utils/PhoneValidators";
import { DetectionService } from "./DetectionService";
import { SessionService } from "./SessionService";

export class PhoneCheckService {
  public constructor(
    private readonly detectionService: DetectionService,
    private readonly sessions: SessionService
  ) {}

  public check(request: PhoneCheckRequest): DetectionResult {
    this.sessions.requireUser();
    this.assertValidRequest(request);

    return this.detectionService.detect(this.toCheckInput(request));
  }

  public toCheckInput(request: PhoneCheckRequest): CheckInput {
    return new CheckInput(
      InputType.Phone,
      "",
      "",
      "",
      [],
      request.phoneNumber.trim()
    );
  }

  private assertValidRequest(request: PhoneCheckRequest): void {
    if (!isValidPhoneFormat(request.phoneNumber)) {
      throw new AppError(
        "Number must contain 10 to 15 digits and may include +, spaces, or hyphens."
      );
    }
  }
}
