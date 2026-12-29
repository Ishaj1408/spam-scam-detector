import { AppConfig } from "./config/AppConfig";
import { AppError } from "./errors/AppError";
import { SqliteDatabase } from "./repositories/SqliteDatabase";
import { ConsoleApp } from "./ui/ConsoleApp";

function startApplication(): void {
  const config = AppConfig.load();
  const database = new SqliteDatabase(config.databasePath);
  const consoleApp = new ConsoleApp(config, database);
  consoleApp.start();
}

try {
  startApplication();
} catch (error) {
  const message =
    error instanceof AppError
      ? error.message
      : "The application failed to start.";
  console.error(message);
  process.exitCode = 1;
}
