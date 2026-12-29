import { AppError } from "../errors/AppError";
import { LookupResult } from "../models/LookupResult";
import { ReportStatus } from "../models/ReportStatus";
import { ScamReport } from "../models/ScamReport";
import { SourceType } from "../models/SourceType";
import { ScamReportRepository } from "./ScamReportRepository";
import { SqliteDatabase } from "./SqliteDatabase";

interface ScamReportRow {
  id: string;
  source_type: string;
  value: string;
  description: string;
  reported_by: string;
  status: string;
  reviewed_by: string;
  created_at: string;
  reviewed_at: string;
}

export class SqliteScamReportRepository implements ScamReportRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public findById(reportId: string): LookupResult<ScamReport> {
    const row = this.database
      .getConnection()
      .prepare("SELECT * FROM scam_reports WHERE id = ?")
      .get(reportId) as ScamReportRow | undefined;

    return row ? LookupResult.hit(this.toReport(row)) : LookupResult.miss();
  }

  public findRecentDuplicate(
    sourceType: SourceType,
    value: string,
    reportedBy: string,
    sinceIso: string
  ): LookupResult<ScamReport> {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM scam_reports
         WHERE source_type = ? AND value = ? AND reported_by = ? AND created_at >= ?
         ORDER BY created_at DESC`
      )
      .get(sourceType, value, reportedBy, sinceIso) as ScamReportRow | undefined;

    return row ? LookupResult.hit(this.toReport(row)) : LookupResult.miss();
  }

  public listByReporter(reportedBy: string): ScamReport[] {
    const rows = this.database
      .getConnection()
      .prepare("SELECT * FROM scam_reports WHERE reported_by = ? ORDER BY id")
      .all(reportedBy) as ScamReportRow[];

    return rows.map((row) => this.toReport(row));
  }

  public listByStatus(status: ReportStatus): ScamReport[] {
    const rows = this.database
      .getConnection()
      .prepare("SELECT * FROM scam_reports WHERE status = ? ORDER BY id")
      .all(status) as ScamReportRow[];

    return rows.map((row) => this.toReport(row));
  }

  public listOverduePending(cutoffIso: string, limit: number): ScamReport[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM scam_reports
         WHERE status = ? AND created_at < ?
         ORDER BY created_at ASC, id ASC
         LIMIT ?`
      )
      .all(ReportStatus.Pending, cutoffIso, limit) as ScamReportRow[];

    return rows.map((row) => this.toReport(row));
  }

  public save(report: ScamReport): void {
    try {
      this.database
        .getConnection()
        .prepare(
          `INSERT INTO scam_reports (
            id, source_type, value, description, reported_by, status,
            reviewed_by, created_at, reviewed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          report.id,
          report.sourceType,
          report.value,
          report.description,
          report.reportedBy,
          report.status,
          report.reviewedBy,
          report.createdAt,
          report.reviewedAt
        );
    } catch (error) {
      throw new AppError(`Could not save report ${report.id}.`, error);
    }
  }

  public update(report: ScamReport): void {
    this.database
      .getConnection()
      .prepare(
        `UPDATE scam_reports
         SET status = ?, reviewed_by = ?, reviewed_at = ?
         WHERE id = ?`
      )
      .run(report.status, report.reviewedBy, report.reviewedAt, report.id);
  }

  public nextReportId(): string {
    const connection = this.database.getConnection();
    const nextId = connection.transaction(() => {
      const counter = connection
        .prepare("SELECT next_value FROM id_counters WHERE name = 'scam_report'")
        .get() as { next_value: number };

      connection
        .prepare(
          "UPDATE id_counters SET next_value = ? WHERE name = 'scam_report'"
        )
        .run(counter.next_value + 1);

      return counter.next_value;
    })();

    return `RPT-${nextId}`;
  }

  private toReport(row: ScamReportRow): ScamReport {
    return new ScamReport(
      row.id,
      row.source_type as SourceType,
      row.value,
      row.description,
      row.reported_by,
      row.status as ReportStatus,
      row.reviewed_by,
      row.created_at,
      row.reviewed_at
    );
  }
}
