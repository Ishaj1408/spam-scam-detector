import { AppError } from "../errors/AppError";
import { CheckInput } from "../models/CheckInput";
import { DetectionResult } from "../models/DetectionResult";
import { InputType } from "../models/InputType";
import { UrlCheckRequest } from "../models/UrlCheckRequest";
import { isValidUrlFormat } from "../utils/UrlValidators";
import { DetectionService } from "./DetectionService";
import { SessionService } from "./SessionService";

export class UrlCheckService {
  public constructor(
    private readonly detectionService: DetectionService,
    private readonly sessions: SessionService
  ) {}

  public check(request: UrlCheckRequest): DetectionResult {
    this.sessions.requireUser();
    this.assertValidRequest(request);

    return this.detectionService.detect(this.toCheckInput(request));
  }

  public toCheckInput(request: UrlCheckRequest): CheckInput {
    return new CheckInput(InputType.Url, "", "", "", [], "", request.url.trim());
  }

  private assertValidRequest(request: UrlCheckRequest): void {
    if (!isValidUrlFormat(request.url)) {
      throw new AppError(
        "URL must start with http:// or https:// and include a valid domain or IP address."
      );
    }
  }
}
