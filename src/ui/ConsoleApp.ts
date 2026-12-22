import { AuthService } from "../services/AuthService";
import { SessionService } from "../services/SessionService";
import { UserManagementService } from "../services/UserManagementService";
import { SchemaInitializer } from "../repositories/SchemaInitializer";
import { SqliteDatabase } from "../repositories/SqliteDatabase";
import { AuthScreens } from "./AuthScreens";
import { ConsolePrompt } from "./ConsolePrompt";
import { RoleMenu } from "./RoleMenu";

export class ConsoleApp {
  public constructor(
    private readonly database: SqliteDatabase,
    private readonly prompt: ConsolePrompt,
    private readonly authService: AuthService,
    private readonly sessions: SessionService,
    private readonly userManagement: UserManagementService
  ) {}

  public async start(): Promise<void> {
    this.database.open();
    new SchemaInitializer(this.database).initialize();
    this.authService.ensureDefaultAdmin();

    const authScreens = new AuthScreens(this.prompt, this.authService);
    const roleMenu = new RoleMenu(
      this.prompt,
      this.authService,
      this.sessions,
      this.userManagement
    );

    let keepRunning = true;
    while (keepRunning) {
      this.printMainMenu();
      const choice = (await this.prompt.ask("Enter your choice: ")).trim();
      if (this.prompt.hasEnded()) {
        keepRunning = false;
        continue;
      }

      if (choice === "1") {
        const user = await authScreens.login();
        if (user) {
          await roleMenu.show(user);
        }
        continue;
      }

      if (choice === "2") {
        await authScreens.signUp();
        continue;
      }

      if (choice === "3") {
        keepRunning = false;
        continue;
      }

      console.log("Please enter 1, 2, or 3.");
    }

    this.prompt.close();
    this.database.close();
    console.log("Goodbye.");
  }

  private printMainMenu(): void {
    console.log("==========================================");
    console.log("SPAM & SCAM DETECTION SYSTEM");
    console.log("==========================================");
    console.log("1. Login");
    console.log("2. Sign Up");
    console.log("3. Exit");
  }
}
