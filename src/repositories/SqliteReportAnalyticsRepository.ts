import { AnalyticsRow } from "../models/AnalyticsRow";
import { ListKind } from "../models/ListKind";
import { SourceType } from "../models/SourceType";
import { extractUrlHost } from "../utils/TextExtractors";
import { ReportAnalyticsRepository } from "./ReportAnalyticsRepository";
import { SqliteDatabase } from "./SqliteDatabase";

interface ReportValueRow {
  source_type: string;
  value: string;
  reported_by: string;
}

export class SqliteReportAnalyticsRepository implements ReportAnalyticsRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public mostReportedNumbers(limit: number): AnalyticsRow[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT value AS label, COUNT(DISTINCT reported_by) AS count
         FROM source_reports
         WHERE source_type = ?
         GROUP BY value
         ORDER BY count DESC, label ASC
         LIMIT ?`
      )
      .all(SourceType.Phone, limit) as Array<{ label: string; count: number }>;
    return rows.map((row) => new AnalyticsRow(row.label, row.count));
  }

  public mostReportedDomains(limit: number): AnalyticsRow[] {
    return this.rankDomains(this.loadDomainReports(), limit, false);
  }

  public blacklistCandidates(limit: number): AnalyticsRow[] {
    return this.rankDomains(this.loadDomainReports(), limit, true);
  }

  private loadDomainReports(): ReportValueRow[] {
    return this.database
      .getConnection()
      .prepare(
        `SELECT source_type, value, reported_by
         FROM scam_reports
         WHERE source_type IN ('EMAIL', 'URL', 'DOMAIN')`
      )
      .all() as ReportValueRow[];
  }

  private rankDomains(
    reports: ReportValueRow[],
    limit: number,
    excludeBlacklisted: boolean
  ): AnalyticsRow[] {
    const counts = new Map<string, number>();
    for (const report of reports) {
      const domain = this.toDomain(report);
      if (domain === "" || (excludeBlacklisted && this.isBlacklistedDomain(domain))) {
        continue;
      }
      counts.set(domain, (counts.get(domain) ?? 0) + 1);
    }

    return [...counts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, limit)
      .map(([label, count]) => new AnalyticsRow(label, count));
  }

  private toDomain(report: ReportValueRow): string {
    if (report.source_type === SourceType.Email) {
      const atIndex = report.value.indexOf("@");
      return atIndex >= 0 ? report.value.slice(atIndex + 1).toLowerCase() : "";
    }
    if (report.source_type === SourceType.Url) {
      return extractUrlHost(report.value);
    }
    if (report.source_type === SourceType.Domain) {
      return report.value.toLowerCase();
    }
    return "";
  }

  private isBlacklistedDomain(domain: string): boolean {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT source_type, value FROM source_lists
         WHERE list_kind = ?`
      )
      .all(ListKind.Blacklist) as Array<{ source_type: string; value: string }>;

    return rows.some((row) => this.blacklistMatchesDomain(row, domain));
  }

  private blacklistMatchesDomain(
    row: { source_type: string; value: string },
    domain: string
  ): boolean {
    if (row.source_type === SourceType.Domain) {
      return row.value.toLowerCase() === domain;
    }
    if (row.source_type === SourceType.Email) {
      return row.value.toLowerCase().endsWith(`@${domain}`);
    }
    if (row.source_type === SourceType.Url) {
      return extractUrlHost(row.value) === domain;
    }
    return false;
  }
}
