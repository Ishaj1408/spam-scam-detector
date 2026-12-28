import { AppConfig } from "../../src/config/AppConfig";
import { SqliteDatabase } from "../../src/repositories/SqliteDatabase";
import { ConsoleApp } from "../../src/ui/ConsoleApp";

describe("ConsoleApp", () => {
  it("opens the database, prints the startup banner, and closes cleanly", () => {
    const config = AppConfig.load({ DATABASE_PATH: ":memory:" });
    const database = new SqliteDatabase(":memory:");
    const consoleApp = new ConsoleApp(config, database);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("SPAM & SCAM DETECTION SYSTEM");
      expect(logSpy).toHaveBeenCalledWith("Project setup is complete.");
      expect(database.isOpen()).toBe(false);
    } finally {
      logSpy.mockRestore();
    }
  });
});
