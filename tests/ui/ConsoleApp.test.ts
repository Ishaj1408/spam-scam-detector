import { ConsoleApp } from "../../src/ui/ConsoleApp";
import { ConsolePrompt } from "../../src/ui/ConsolePrompt";
import { AuthTestContext } from "../helpers/AuthTestContext";
import { DetectionService } from "../../src/services/DetectionService";
import { loadRuleConfig } from "../../src/detection/RuleConfig";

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
      context.sourceLists,
      new DetectionService(loadRuleConfig(), context.sourceLists, context.sessions)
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

  it("runs a detection check and prints score, verdict, and triggered rules", async () => {
    const context = new AuthTestContext();
    const consoleApp = new ConsoleApp(
      context.database,
      new ScriptedPrompt([
        "1",
        "admin@spamscam.local",
        "Admin1234",
        "4",
        "1",
        "support@paypa1-secure.com",
        "Your account is suspended",
        "Click http://bit.ly/x9Kd to verify now or lose access.",
        "",
        "9",
        "3",
      ]),
      context.authService,
      context.sessions,
      context.userManagement,
      context.sourceLists,
      new DetectionService(loadRuleConfig(), context.sourceLists, context.sessions)
    );
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("4. Run Detection");
      expect(logSpy).toHaveBeenCalledWith("Analyzing...");
      expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/^Risk Score : \d+ \/ 100$/));
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SCAM");
      expect(logSpy).toHaveBeenCalledWith("[+30] Look-alike domain (paypa1 vs paypal)");
      expect(logSpy).toHaveBeenCalledWith("[+25] Shortened URL detected (http://bit.ly/x9Kd)");
      expect(logSpy).toHaveBeenCalledWith("[+20] Urgency language");
      expect(logSpy).toHaveBeenCalledWith("[+13] Account threat wording");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });
});
