import { ReportStatus } from "./ReportStatus";
import { SourceType } from "./SourceType";

export class ScamReport {
  public constructor(
    public readonly id: string,
    public readonly sourceType: SourceType,
    public readonly value: string,
    public readonly description: string,
    public readonly reportedBy: string,
    public readonly status: ReportStatus,
    public readonly reviewedBy: string,
    public readonly createdAt: string,
    public readonly reviewedAt: string
  ) {}
}
