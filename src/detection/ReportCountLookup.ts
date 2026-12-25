import { SourceType } from "../models/SourceType";

export interface ReportCountLookup {
  countReports(sourceType: SourceType, value: string): number;
  countRecentReports(
    sourceType: SourceType,
    value: string,
    sinceIso: string
  ): number;
}
