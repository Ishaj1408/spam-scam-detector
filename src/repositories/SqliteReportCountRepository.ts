import { SourceType } from "../models/SourceType";
import { normalizeSourceValue } from "../utils/SourceNormalizer";
import { ReportCountRepository } from "./ReportCountRepository";
import { SqliteDatabase } from "./SqliteDatabase";

export class SqliteReportCountRepository implements ReportCountRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public countReports(sourceType: SourceType, value: string): number {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT COUNT(DISTINCT reported_by) AS report_count
         FROM source_reports
         WHERE source_type = ? AND value = ?`
      )
      .get(sourceType, normalizeSourceValue(sourceType, value)) as {
      report_count: number;
    };

    return row.report_count;
  }

  public countRecentReports(
    sourceType: SourceType,
    value: string,
    sinceIso: string
  ): number {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT COUNT(DISTINCT reported_by) AS report_count
         FROM source_reports
         WHERE source_type = ? AND value = ? AND created_at >= ?`
      )
      .get(
        sourceType,
        normalizeSourceValue(sourceType, value),
        sinceIso
      ) as { report_count: number };

    return row.report_count;
  }

  public saveReport(
    sourceType: SourceType,
    value: string,
    reportedBy: string,
    createdAt: string
  ): void {
    this.database
      .getConnection()
      .prepare(
        `INSERT INTO source_reports (source_type, value, reported_by, created_at)
         VALUES (?, ?, ?, ?)`
      )
      .run(
        sourceType,
        normalizeSourceValue(sourceType, value),
        reportedBy,
        createdAt
      );
  }
}
