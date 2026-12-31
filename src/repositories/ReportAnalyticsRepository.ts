import { AnalyticsRow } from "../models/AnalyticsRow";

export interface ReportAnalyticsRepository {
  mostReportedNumbers(limit: number): AnalyticsRow[];
  mostReportedDomains(limit: number): AnalyticsRow[];
  blacklistCandidates(limit: number): AnalyticsRow[];
}
