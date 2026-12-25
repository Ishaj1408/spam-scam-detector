import { AppError } from "../errors/AppError";
import { ListKind } from "../models/ListKind";
import { LookupResult } from "../models/LookupResult";
import { SourceListEntry } from "../models/SourceListEntry";
import { SourceType } from "../models/SourceType";
import { SourceListRepository } from "./SourceListRepository";
import { SqliteDatabase } from "./SqliteDatabase";

interface SourceListRow {
  id: string;
  list_kind: string;
  source_type: string;
  value: string;
  reason: string;
  added_by: string;
  created_at: string;
}

export class SqliteSourceListRepository implements SourceListRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public findById(entryId: string): LookupResult<SourceListEntry> {
    const row = this.database
      .getConnection()
      .prepare("SELECT * FROM source_lists WHERE id = ?")
      .get(entryId) as SourceListRow | undefined;

    return row ? LookupResult.hit(this.toEntry(row)) : LookupResult.miss();
  }

  public findMatch(
    listKind: ListKind,
    sourceType: SourceType,
    value: string
  ): LookupResult<SourceListEntry> {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM source_lists
         WHERE list_kind = ? AND source_type = ? AND value = ?`
      )
      .get(listKind, sourceType, value) as SourceListRow | undefined;

    return row ? LookupResult.hit(this.toEntry(row)) : LookupResult.miss();
  }

  public findAnyMatch(
    sourceType: SourceType,
    value: string
  ): LookupResult<SourceListEntry> {
    const row = this.database
      .getConnection()
      .prepare(
        `SELECT * FROM source_lists
         WHERE source_type = ? AND value = ?
         ORDER BY CASE list_kind WHEN 'WHITELIST' THEN 0 ELSE 1 END`
      )
      .get(sourceType, value) as SourceListRow | undefined;

    return row ? LookupResult.hit(this.toEntry(row)) : LookupResult.miss();
  }

  public listByKind(listKind: ListKind): SourceListEntry[] {
    const rows = this.database
      .getConnection()
      .prepare("SELECT * FROM source_lists WHERE list_kind = ? ORDER BY id")
      .all(listKind) as SourceListRow[];

    return rows.map((row) => this.toEntry(row));
  }

  public save(entry: SourceListEntry): void {
    try {
      this.database
        .getConnection()
        .prepare(
          `INSERT INTO source_lists (
            id, list_kind, source_type, value, reason, added_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          entry.id,
          entry.listKind,
          entry.sourceType,
          entry.value,
          entry.reason,
          entry.addedBy,
          entry.createdAt
        );
    } catch (error) {
      throw new AppError(`Could not save list entry ${entry.value}.`, error);
    }
  }

  public deleteById(entryId: string): void {
    this.database
      .getConnection()
      .prepare("DELETE FROM source_lists WHERE id = ?")
      .run(entryId);
  }

  public nextEntryId(): string {
    const connection = this.database.getConnection();
    const nextId = connection.transaction(() => {
      const counter = connection
        .prepare("SELECT next_value FROM id_counters WHERE name = 'source_list'")
        .get() as { next_value: number };

      connection
        .prepare(
          "UPDATE id_counters SET next_value = ? WHERE name = 'source_list'"
        )
        .run(counter.next_value + 1);

      return counter.next_value;
    })();

    return `LST-${nextId}`;
  }

  private toEntry(row: SourceListRow): SourceListEntry {
    return new SourceListEntry(
      row.id,
      row.list_kind as ListKind,
      row.source_type as SourceType,
      row.value,
      row.reason,
      row.added_by,
      row.created_at
    );
  }
}
