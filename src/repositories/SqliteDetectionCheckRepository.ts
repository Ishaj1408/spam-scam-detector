import { AppError } from "../errors/AppError";
import { AnalyticsRow } from "../models/AnalyticsRow";
import { DetectionCheck } from "../models/DetectionCheck";
import { InputType } from "../models/InputType";
import { RuleHit } from "../models/RuleHit";
import { ScamCategory } from "../models/ScamCategory";
import { Verdict } from "../models/Verdict";
import {
  CheckFilters,
  DetectionCheckRepository,
} from "./DetectionCheckRepository";
import { SqliteDatabase } from "./SqliteDatabase";

const QUERY_LIMIT = 100;

interface CheckRow {
  id: string;
  user_id: string;
  input_type: string;
  source_value: string;
  domain: string;
  score: number;
  verdict: string;
  category: string;
  created_at: string;
}

export class SqliteDetectionCheckRepository implements DetectionCheckRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public nextCheckId(): string {
    const connection = this.database.getConnection();
    const nextId = connection.transaction(() => {
      const counter = connection
        .prepare("SELECT next_value FROM id_counters WHERE name = 'detection_check'")
        .get() as { next_value: number };
      connection
        .prepare(
          "UPDATE id_counters SET next_value = ? WHERE name = 'detection_check'"
        )
        .run(counter.next_value + 1);
      return counter.next_value;
    })();

    return `CHK-${nextId}`;
  }

  public save(check: DetectionCheck, triggeredRules: RuleHit[]): void {
    const connection = this.database.getConnection();
    try {
      connection.transaction(() => {
        connection
          .prepare(
            `INSERT INTO detection_checks (
              id, user_id, input_type, source_value, domain, score, verdict, category, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            check.id,
            check.userId,
            check.inputType,
            check.sourceValue,
            check.domain,
            check.score,
            check.verdict,
            check.category,
            check.createdAt
          );

        const insertHit = connection.prepare(
          `INSERT INTO detection_rule_hits (check_id, rule_name, points)
           VALUES (?, ?, ?)`
        );
        for (const rule of triggeredRules) {
          insertHit.run(check.id, rule.ruleName, rule.points);
        }
      })();
    } catch (error) {
      throw new AppError(`Could not save check ${check.id}.`, error);
    }
  }

  public listByUser(userId: string): DetectionCheck[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM detection_checks
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(userId, QUERY_LIMIT) as CheckRow[];
    return rows.map((row) => this.toCheck(row));
  }

  public listFiltered(filters: CheckFilters): DetectionCheck[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM detection_checks
         WHERE ${this.whereClause()}
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .all(...this.whereValues(filters), QUERY_LIMIT) as CheckRow[];
    return rows.map((row) => this.toCheck(row));
  }

  public countByVerdict(filters: CheckFilters): AnalyticsRow[] {
    return this.countGrouped("verdict", filters);
  }

  public countByCategory(filters: CheckFilters): AnalyticsRow[] {
    return this.countGrouped("category", filters);
  }

  public countByDay(filters: CheckFilters): AnalyticsRow[] {
    return this.countGrouped("substr(created_at, 1, 10)", filters);
  }

  public countByWeek(filters: CheckFilters): AnalyticsRow[] {
    return this.countGrouped("strftime('%Y-W%W', created_at)", filters);
  }

  public topTriggeredRules(filters: CheckFilters): AnalyticsRow[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT detection_rule_hits.rule_name AS label, COUNT(*) AS count
         FROM detection_rule_hits
         INNER JOIN detection_checks
           ON detection_checks.id = detection_rule_hits.check_id
         WHERE ${this.whereClause()}
         GROUP BY detection_rule_hits.rule_name
         ORDER BY count DESC, label ASC
         LIMIT ?`
      )
      .all(...this.whereValues(filters), QUERY_LIMIT) as Array<{
      label: string;
      count: number;
    }>;
    return rows.map((row) => new AnalyticsRow(row.label, row.count));
  }

  public risingCategoryThisWeek(
    weekStartIso: string,
    previousWeekStartIso: string
  ): AnalyticsRow[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT category AS label,
                SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS current_count,
                SUM(CASE WHEN created_at >= ? AND created_at < ? THEN 1 ELSE 0 END) AS previous_count
         FROM detection_checks
         WHERE created_at >= ?
         GROUP BY category
         ORDER BY (current_count - previous_count) DESC, label ASC`
      )
      .all(weekStartIso, previousWeekStartIso, weekStartIso, previousWeekStartIso) as Array<{
      label: string;
      current_count: number;
      previous_count: number;
    }>;

    return rows.map(
      (row) =>
        new AnalyticsRow(
          row.label,
          row.current_count - row.previous_count,
          `this week ${row.current_count}, previous week ${row.previous_count}`
        )
    );
  }

  private countGrouped(column: string, filters: CheckFilters): AnalyticsRow[] {
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT ${column} AS label, COUNT(*) AS count
         FROM detection_checks
         WHERE ${this.whereClause()}
         GROUP BY ${column}
         ORDER BY count DESC, label ASC`
      )
      .all(...this.whereValues(filters)) as Array<{ label: string; count: number }>;
    return rows.map((row) => new AnalyticsRow(row.label, row.count));
  }

  private whereClause(): string {
    return `(? = '' OR created_at >= ?)
        AND (? = '' OR created_at <= ?)
        AND (? = '' OR verdict = ?)
        AND (? = '' OR category = ?)`;
  }

  private whereValues(filters: CheckFilters): string[] {
    const fromDate = filters.fromDate === "" ? "" : `${filters.fromDate}T00:00:00.000Z`;
    const toDate = filters.toDate === "" ? "" : `${filters.toDate}T23:59:59.999Z`;
    return [
      filters.fromDate,
      fromDate,
      filters.toDate,
      toDate,
      filters.verdict,
      filters.verdict,
      filters.category,
      filters.category,
    ];
  }

  private toCheck(row: CheckRow): DetectionCheck {
    return new DetectionCheck(
      row.id,
      row.user_id,
      row.input_type as InputType,
      row.source_value,
      row.domain,
      row.score,
      row.verdict as Verdict,
      row.category as ScamCategory,
      row.created_at
    );
  }
}
