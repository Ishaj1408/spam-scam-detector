import { AiCheckAnalysis } from "../models/AiCheckAnalysis";
import { CheckInput } from "../models/CheckInput";
import { DetectionCheck } from "../models/DetectionCheck";
import { DetectionResult } from "../models/DetectionResult";
import { DetectionCheckRepository } from "../repositories/DetectionCheckRepository";
import { domainFromInput, sourceValueFromInput } from "../utils/CheckSourceExtractor";
import { AuditAction } from "../models/AuditAction";
import { AuditService } from "./AuditService";
import { SessionService } from "./SessionService";

export class CheckHistoryService {
  public constructor(
    private readonly checks: DetectionCheckRepository,
    private readonly sessions: SessionService,
    private readonly clock: () => Date = () => new Date(),
    private readonly audit?: AuditService
  ) {}

  public record(
    input: CheckInput,
    result: DetectionResult,
    analysis: AiCheckAnalysis
  ): DetectionCheck {
    const user = this.sessions.requireUser();
    const check = new DetectionCheck(
      this.checks.nextCheckId(),
      user.id,
      input.inputType,
      sourceValueFromInput(input),
      domainFromInput(input),
      analysis.finalScore,
      analysis.finalVerdict,
      analysis.category,
      this.clock().toISOString()
    );
    this.checks.save(check, result.triggeredRules);
    this.audit?.record(
      AuditAction.Check,
      check.id,
      `${check.inputType} ${check.verdict} ${check.score}`
    );
    return check;
  }

  public listOwnChecks(): DetectionCheck[] {
    return this.checks.listByUser(this.sessions.requireUser().id);
  }
}
