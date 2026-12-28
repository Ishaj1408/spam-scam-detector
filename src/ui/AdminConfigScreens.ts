import { AdminConfigService } from "../services/AdminConfigService";
import { ConsolePrompt } from "./ConsolePrompt";

export class AdminConfigScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly adminConfig: AdminConfigService
  ) {}

  public async open(): Promise<void> {
    console.log("--- Admin Config ---");
    console.log("1. View detection rules");
    console.log("2. Enable or disable a rule");
    console.log("3. Change a rule weight");
    console.log("4. Change score thresholds");
    console.log("5. Change keyword lists");
    console.log("6. Select AI provider");
    console.log("7. Back");

    const choice = (await this.prompt.ask("Enter your choice: ")).trim();
    if (choice === "1") {
      this.showRules();
      return;
    }
    if (choice === "2") {
      await this.changeEnabled();
      return;
    }
    if (choice === "3") {
      await this.changeWeight();
      return;
    }
    if (choice === "4") {
      await this.changeThresholds();
      return;
    }
    if (choice === "5") {
      await this.changeKeywords();
      return;
    }
    if (choice === "6") {
      await this.changeAiProvider();
      return;
    }
    if (choice !== "7") {
      console.log("Please enter a valid admin config option.");
    }
  }

  private showRules(): void {
    for (const rule of this.adminConfig.listRules()) {
      const state = rule.enabled ? "ENABLED" : "DISABLED";
      console.log(`${rule.id} | ${rule.name} | ${state} | ${rule.weight}`);
    }
  }

  private async changeEnabled(): Promise<void> {
    this.showRules();
    const ruleId = (await this.prompt.ask("Enter rule ID: ")).trim();
    const state = (await this.prompt.ask("Enable or disable (E/D): ")).trim().toUpperCase();
    if (state !== "E" && state !== "D") {
      console.log("Please enter E to enable or D to disable.");
      return;
    }

    const updated = this.adminConfig.setRuleEnabled(ruleId, state === "E");
    console.log(`${updated.id} is now ${updated.enabled ? "ENABLED" : "DISABLED"}.`);
  }

  private async changeWeight(): Promise<void> {
    this.showRules();
    const ruleId = (await this.prompt.ask("Enter rule ID: ")).trim();
    const weightInput = (await this.prompt.ask("Enter weight (0-100): ")).trim();
    if (weightInput === "") {
      console.log("Rule weight is required.");
      return;
    }

    const weight = Number(weightInput);
    const updated = this.adminConfig.setRuleWeight(ruleId, weight);
    console.log(`${updated.id} weight is now ${updated.weight}.`);
  }

  private async changeThresholds(): Promise<void> {
    const current = this.adminConfig.thresholds();
    console.log(
      `Current thresholds: SAFE <= ${current.safeMaxScore}, SUSPICIOUS <= ${current.suspiciousMaxScore}, SPAM / SCAM >= ${current.scamMinScore}`
    );
    const safeMaxScore = Number((await this.prompt.ask("SAFE max score: ")).trim());
    const suspiciousMaxScore = Number((await this.prompt.ask("SUSPICIOUS max score: ")).trim());
    const scamMinScore = Number((await this.prompt.ask("SPAM / SCAM min score: ")).trim());
    this.adminConfig.setThresholds(safeMaxScore, suspiciousMaxScore, scamMinScore);
    console.log("Score thresholds updated.");
  }

  private async changeKeywords(): Promise<void> {
    const group = (await this.prompt.ask("Keyword group (urgency, threat, lottery, otp, impersonation): ")).trim();
    console.log(`Current keywords: ${this.adminConfig.keywords(group).join(", ")}`);
    const nextKeywords = (await this.prompt.ask("Enter keywords separated by commas: "))
      .split(",")
      .map((keyword) => keyword.trim());
    this.adminConfig.setKeywords(group, nextKeywords);
    console.log("Keyword list updated.");
  }

  private async changeAiProvider(): Promise<void> {
    const current = this.adminConfig.aiSettings();
    console.log(`Current AI provider: ${current.provider}`);
    const provider = (await this.prompt.ask("AI provider (gemini or groq): ")).trim();
    const model = (await this.prompt.ask("Model name: ")).trim();
    const timeoutMs = Number((await this.prompt.ask("Timeout in milliseconds: ")).trim());
    const updated = this.adminConfig.setAiSettings(provider, model, timeoutMs);
    console.log(`AI provider is now ${updated.provider}. API keys stay in .env.`);
  }
}
