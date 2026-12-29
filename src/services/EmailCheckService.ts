import { AppError } from "../errors/AppError";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { EmailCheckRequest } from "../models/EmailCheckRequest";
import { InputType } from "../models/InputType";
import { isValidEmail } from "../utils/AuthValidators";
import { extractUrls } from "../utils/TextExtractors";
import { DetectionService } from "./DetectionService";
import { SessionService } from "./SessionService";

export class EmailCheckService {
  public constructor(
    private readonly detectionService: DetectionService,
    private readonly sessions: SessionService
  ) {}

  public check(request: EmailCheckRequest): DetectionResult {
    this.sessions.requireUser();
    this.assertValidRequest(request);

    return this.detectionService.detect(this.toCheckInput(request));
  }

  public toCheckInput(request: EmailCheckRequest): CheckInput {
    return new CheckInput(
      InputType.Email,
      request.sender.trim(),
      request.subject.trim(),
      request.body.trim(),
      request.attachmentNames
    );
  }

  public extractLinks(request: EmailCheckRequest): string[] {
    return extractUrls(`${request.subject} ${request.body}`);
  }

  private assertValidRequest(request: EmailCheckRequest): void {
    if (!isValidEmail(request.sender)) {
      throw new AppError("Sender must be a valid email address.");
    }

    if (request.body.trim() === "") {
      throw new AppError("Email body is required.");
    }
  }
}
