import { AnalyticsRow } from "../models/AnalyticsRow";
import { DetectionCheck } from "../models/DetectionCheck";
import { RuleHit } from "../models/RuleHit";

export interface CheckFilters {
  fromDate: string;
  toDate: string;
  verdict: string;
  category: string;
}

export interface DetectionCheckRepository {
  nextCheckId(): string;
  save(check: DetectionCheck, triggeredRules: RuleHit[]): void;
  listByUser(userId: string): DetectionCheck[];
  listFiltered(filters: CheckFilters): DetectionCheck[];
  countByVerdict(filters: CheckFilters): AnalyticsRow[];
  countByCategory(filters: CheckFilters): AnalyticsRow[];
  countByDay(filters: CheckFilters): AnalyticsRow[];
  countByWeek(filters: CheckFilters): AnalyticsRow[];
  topTriggeredRules(filters: CheckFilters): AnalyticsRow[];
  risingCategoryThisWeek(weekStartIso: string, previousWeekStartIso: string): AnalyticsRow[];
}
