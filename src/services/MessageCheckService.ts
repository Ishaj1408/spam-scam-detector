import { AppError } from "../errors/AppError";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { MessageCheckRequest } from "../models/MessageCheckRequest";
import { extractPhoneNumbers, extractUrls } from "../utils/TextExtractors";
import { DetectionService } from "./DetectionService";
import { SessionService } from "./SessionService";

export class MessageCheckService {
  public constructor(
    private readonly detectionService: DetectionService,
    private readonly sessions: SessionService
  ) {}

  public check(request: MessageCheckRequest): DetectionResult {
    this.sessions.requireUser();
    this.assertValidRequest(request);

    return this.detectionService.detect(this.toCheckInput(request));
  }

  public toCheckInput(request: MessageCheckRequest): CheckInput {
    return new CheckInput(InputType.Message, "", "", request.body.trim());
  }

  public extractLinks(request: MessageCheckRequest): string[] {
    return extractUrls(request.body);
  }

  public extractNumbers(request: MessageCheckRequest): string[] {
    return extractPhoneNumbers(request.body);
  }

  private assertValidRequest(request: MessageCheckRequest): void {
    if (request.body.trim() === "") {
      throw new AppError("Message text is required.");
    }
  }
}
