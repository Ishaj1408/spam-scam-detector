import { AppError } from "../errors/AppError";
import { ListKind } from "../models/ListKind";
import { parseSourceType } from "../models/SourceType";
import { SourceListService } from "../services/SourceListService";
import { ConsolePrompt } from "./ConsolePrompt";

export class SourceListScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly sourceLists: SourceListService
  ) {}

  public async manageList(listKind: ListKind): Promise<void> {
    this.printEntries(listKind);
    console.log("1. Add entry");
    console.log("2. Remove entry");
    console.log("3. Back");

    const choice = (await this.prompt.ask("Enter your choice: ")).trim();
    if (choice === "1") {
      await this.addEntry(listKind);
      return;
    }
    if (choice === "2") {
      await this.removeEntry(listKind);
      return;
    }
    if (choice !== "3") {
      console.log("Please enter 1, 2, or 3.");
    }
  }

  public async addBlacklistEntry(): Promise<void> {
    await this.addEntry(ListKind.Blacklist);
  }

  public viewBlacklist(): void {
    this.printEntries(ListKind.Blacklist);
  }

  public async manageAnalystBlacklist(): Promise<void> {
    this.viewBlacklist();
    console.log("1. Add entry");
    console.log("2. Back");

    const choice = (await this.prompt.ask("Enter your choice: ")).trim();
    if (choice === "1") {
      await this.addBlacklistEntry();
      return;
    }
    if (choice !== "2") {
      console.log("Please enter 1 or 2.");
    }
  }

  private printEntries(listKind: ListKind): void {
    const entries = this.sourceLists.listEntries(listKind);
    console.log(`--- ${listKind} ---`);
    if (entries.length === 0) {
      console.log("No entries found.");
      return;
    }

    for (const entry of entries) {
      console.log(
        `${entry.id} | ${entry.sourceType} | ${entry.value} | ${entry.reason}`
      );
    }
  }

  private async addEntry(listKind: ListKind): Promise<void> {
    const sourceType = parseSourceType(
      await this.prompt.ask("Enter type (EMAIL, PHONE, URL, DOMAIN, PAYMENT_ID): ")
    );
    const value = await this.prompt.ask("Enter value: ");
    const reason = await this.prompt.ask("Enter reason: ");
    const entry = this.sourceLists.addEntry(listKind, sourceType, value, reason);
    console.log(`Added ${entry.value} to the ${listKind.toLowerCase()}. ID: ${entry.id}`);
  }

  private async removeEntry(listKind: ListKind): Promise<void> {
    const entryId = (await this.prompt.ask("Enter entry ID to remove: ")).trim();
    if (entryId === "") {
      return;
    }

    this.sourceLists.removeEntry(listKind, entryId);
    console.log(`Removed ${entryId} from the ${listKind.toLowerCase()}.`);
  }
}
