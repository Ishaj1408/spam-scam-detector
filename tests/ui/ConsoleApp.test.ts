import { ConsoleApp } from "../../src/ui/ConsoleApp";
import { ConsolePrompt } from "../../src/ui/ConsolePrompt";
import { AuthTestContext } from "../helpers/AuthTestContext";

class ScriptedPrompt implements ConsolePrompt {
  public constructor(private readonly answers: string[]) {}

  public async ask(): Promise<string> {
    return this.answers.shift() ?? "3";
  }

  public close(): void {}

  public hasEnded(): boolean {
    return false;
  }
}

describe("ConsoleApp", () => {
  it("shows the main menu and exits when the user chooses 3", async () => {
    const context = new AuthTestContext();
    const consoleApp = new ConsoleApp(
      context.database,
      new ScriptedPrompt(["3"]),
      context.authService,
      context.sessions,
      context.userManagement,
      context.sourceLists
    );
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("1. Login");
      expect(logSpy).toHaveBeenCalledWith("2. Sign Up");
      expect(logSpy).toHaveBeenCalledWith("3. Exit");
      expect(logSpy).toHaveBeenCalledWith("Goodbye.");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });
});
