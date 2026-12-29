import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { AppError } from "../errors/AppError";

export class SqliteDatabase {
  private connection: Database.Database | undefined;

  public constructor(private readonly databasePath: string) {}

  public open(): void {
    if (this.connection) {
      return;
    }

    try {
      this.ensureParentDirectory();
      this.connection = new Database(this.databasePath);
      this.connection.pragma("foreign_keys = ON");
      this.createSetupTable();
    } catch (error) {
      throw new AppError(
        `Could not open the SQLite database at ${this.databasePath}.`,
        error
      );
    }
  }

  public close(): void {
    if (!this.connection) {
      return;
    }

    this.connection.close();
    this.connection = undefined;
  }

  public getConnection(): Database.Database {
    if (!this.connection) {
      throw new AppError("The SQLite database is not open.");
    }

    return this.connection;
  }

  public runInTransaction<T>(work: () => T): T {
    return this.getConnection().transaction(work)();
  }

  public isOpen(): boolean {
    return this.connection !== undefined;
  }

  private ensureParentDirectory(): void {
    if (this.databasePath === ":memory:") {
      return;
    }

    const parentDirectory = path.dirname(this.databasePath);
    fs.mkdirSync(parentDirectory, { recursive: true });
  }

  private createSetupTable(): void {
    this.getConnection().exec(`
      CREATE TABLE IF NOT EXISTS schema_setup (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        initialized_at TEXT NOT NULL
      );
    `);

    this.getConnection()
      .prepare(
        `INSERT OR IGNORE INTO schema_setup (id, initialized_at)
         VALUES (1, datetime('now'))`
      )
      .run();
  }
}
