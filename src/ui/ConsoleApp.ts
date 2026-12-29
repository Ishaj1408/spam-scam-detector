import { AppConfig } from "../config/AppConfig";
import { SqliteDatabase } from "../repositories/SqliteDatabase";

export class ConsoleApp {
  public constructor(
    private readonly config: AppConfig,
    private readonly database: SqliteDatabase
  ) {}

  public start(): void {
    this.database.open();

    console.log("==========================================");
    console.log("SPAM & SCAM DETECTION SYSTEM");
    console.log("==========================================");
    console.log(`Database: ${this.config.databasePath}`);
    console.log("Project setup is complete.");
    console.log("Next feature: authentication.");

    this.database.close();
  }
}
