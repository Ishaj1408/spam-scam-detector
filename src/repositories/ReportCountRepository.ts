import { SourceType } from "../models/SourceType";
import { ReportCountLookup } from "../detection/ReportCountLookup";

export interface ReportCountRepository extends ReportCountLookup {
  saveReport(
    sourceType: SourceType,
    value: string,
    reportedBy: string,
    createdAt: string
  ): void;
}
