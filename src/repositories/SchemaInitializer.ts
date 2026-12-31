import { SqliteDatabase } from "./SqliteDatabase";

export class SchemaInitializer {
  public constructor(private readonly database: SqliteDatabase) {}

  public initialize(): void {
    this.database.getConnection().exec(`
      CREATE TABLE IF NOT EXISTS schema_setup (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        initialized_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        failed_login_count INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS id_counters (
        name TEXT PRIMARY KEY,
        next_value INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS source_lists (
        id TEXT PRIMARY KEY,
        list_kind TEXT NOT NULL,
        source_type TEXT NOT NULL,
        value TEXT NOT NULL,
        reason TEXT NOT NULL,
        added_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE (list_kind, source_type, value)
      );

      CREATE TABLE IF NOT EXISTS source_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source_type TEXT NOT NULL,
        value TEXT NOT NULL,
        reported_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS scam_reports (
        id TEXT PRIMARY KEY,
        source_type TEXT NOT NULL,
        value TEXT NOT NULL,
        description TEXT NOT NULL,
        reported_by TEXT NOT NULL,
        status TEXT NOT NULL,
        reviewed_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        reviewed_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS detection_checks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        input_type TEXT NOT NULL,
        source_value TEXT NOT NULL,
        domain TEXT NOT NULL,
        score INTEGER NOT NULL,
        verdict TEXT NOT NULL,
        category TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS detection_rule_hits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        check_id TEXT NOT NULL,
        rule_name TEXT NOT NULL,
        points INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        related_id TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS admin_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        alert_type TEXT NOT NULL,
        related_id TEXT NOT NULL,
        verdict TEXT NOT NULL,
        score INTEGER NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
    `);

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO schema_setup (id, initialized_at)
         VALUES (1, datetime('now'))`
      )
      .run();

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO id_counters (name, next_value)
         VALUES ('user', 1001)`
      )
      .run();

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO id_counters (name, next_value)
         VALUES ('source_list', 1001)`
      )
      .run();

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO id_counters (name, next_value)
         VALUES ('scam_report', 1001)`
      )
      .run();

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO id_counters (name, next_value)
         VALUES ('detection_check', 1001)`
      )
      .run();

    this.database
      .getConnection()
      .prepare(
        `INSERT OR IGNORE INTO id_counters (name, next_value)
         VALUES ('audit_log', 1001)`
      )
      .run();
  }
}
