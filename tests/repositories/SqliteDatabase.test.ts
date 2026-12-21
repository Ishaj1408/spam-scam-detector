import fs from "fs";
import os from "os";
import path from "path";
import { AppError } from "../../src/errors/AppError";
import { SqliteDatabase } from "../../src/repositories/SqliteDatabase";

describe("SqliteDatabase", () => {
  let temporaryDirectory: string;
  let databasePath: string;
  let database: SqliteDatabase;

  beforeEach(() => {
    temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "spam-scam-"));
    databasePath = path.join(temporaryDirectory, "setup.db");
    database = new SqliteDatabase(databasePath);
  });

  afterEach(() => {
    database.close();
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  it("creates the database file and setup table", () => {
    database.open();

    const setupRow = database
      .getConnection()
      .prepare("SELECT id FROM schema_setup WHERE id = 1")
      .get() as { id: number };

    expect(fs.existsSync(databasePath)).toBe(true);
    expect(setupRow.id).toBe(1);
    expect(database.isOpen()).toBe(true);
  });

  it("throws a clear error when the connection is used before open", () => {
    expect(() => database.getConnection()).toThrow(AppError);
  });

  it("closes the connection", () => {
    database.open();
    database.close();

    expect(database.isOpen()).toBe(false);
  });
});
