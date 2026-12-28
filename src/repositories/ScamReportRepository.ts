import { LookupResult } from "../models/LookupResult";
import { ReportStatus } from "../models/ReportStatus";
import { ScamReport } from "../models/ScamReport";
import { SourceType } from "../models/SourceType";

export interface ScamReportRepository {
  findById(reportId: string): LookupResult<ScamReport>;
  findRecentDuplicate(
    sourceType: SourceType,
    value: string,
    reportedBy: string,
    sinceIso: string
  ): LookupResult<ScamReport>;
  listByReporter(reportedBy: string): ScamReport[];
  listByStatus(status: ReportStatus): ScamReport[];
  listOverduePending(cutoffIso: string, limit: number): ScamReport[];
  save(report: ScamReport): void;
  update(report: ScamReport): void;
  nextReportId(): string;
}
