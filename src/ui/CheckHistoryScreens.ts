import { CheckHistoryService } from "../services/CheckHistoryService";

export class CheckHistoryScreens {
  public constructor(private readonly history: CheckHistoryService) {}

  public showOwnHistory(): void {
    console.log("--- Check History ---");
    const checks = this.history.listOwnChecks();
    if (checks.length === 0) {
      console.log("No checks found.");
      return;
    }

    for (const check of checks) {
      const source = check.sourceValue === "" ? check.inputType : check.sourceValue;
      console.log(
        `${check.id} | ${check.inputType} | ${source} | ${check.verdict} | ${check.score} | ${check.category}`
      );
    }
  }
}
