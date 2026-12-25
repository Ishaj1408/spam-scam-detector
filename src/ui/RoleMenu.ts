import { AppError } from "../errors/AppError";
import { ListKind } from "../models/ListKind";
import { UserProfile } from "../models/UserAccount";
import { parseUserRole, UserRole } from "../models/UserRole";
import { AuthService } from "../services/AuthService";
import { SessionService } from "../services/SessionService";
import { UserManagementService } from "../services/UserManagementService";
import { ConsolePrompt } from "./ConsolePrompt";
import { DetectionScreens } from "./DetectionScreens";
import { EmailCheckScreens } from "./EmailCheckScreens";
import { MessageCheckScreens } from "./MessageCheckScreens";
import { PhoneCheckScreens } from "./PhoneCheckScreens";
import { SourceListScreens } from "./SourceListScreens";
import { PaymentIdCheckScreens } from "./PaymentIdCheckScreens";
import { AnalyticsScreens } from "./AnalyticsScreens";
import { AdminConfigScreens } from "./AdminConfigScreens";
import { AuditScreens } from "./AuditScreens";
import { CheckHistoryScreens } from "./CheckHistoryScreens";
import { ReportScreens } from "./ReportScreens";
import { UrlCheckScreens } from "./UrlCheckScreens";

export class RoleMenu {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly authService: AuthService,
    private readonly sessions: SessionService,
    private readonly userManagement: UserManagementService,
    private readonly sourceListScreens: SourceListScreens,
    private readonly detectionScreens: DetectionScreens,
    private readonly emailCheckScreens: EmailCheckScreens,
    private readonly messageCheckScreens: MessageCheckScreens,
    private readonly phoneCheckScreens: PhoneCheckScreens,
    private readonly urlCheckScreens: UrlCheckScreens,
    private readonly paymentIdCheckScreens: PaymentIdCheckScreens,
    private readonly reportScreens: ReportScreens,
    private readonly analyticsScreens: AnalyticsScreens,
    private readonly checkHistoryScreens: CheckHistoryScreens,
    private readonly auditScreens: AuditScreens,
    private readonly adminConfigScreens: AdminConfigScreens
  ) {}

  public async show(user: UserProfile): Promise<void> {
    let stayInMenu = true;

    while (stayInMenu) {
      if (!this.sessions.isActive()) {
        console.log("Your session has expired. Please log in again.");
        return;
      }

      this.printMenu(user.role);
      const choice = (await this.prompt.ask("Enter your choice: ")).trim();
      if (this.prompt.hasEnded()) {
        this.authService.logout();
        return;
      }
      stayInMenu = await this.handleChoice(choice, user);
      const refreshedUser = this.sessions.isActive()
        ? this.sessions.requireUser()
        : user;
      user = refreshedUser;
    }
  }

  private printMenu(role: UserRole): void {
    console.log("------------------------------------------");
    console.log(`${role} MENU`);
    console.log("------------------------------------------");

    if (role === UserRole.Admin) {
      console.log("1. Manage Users");
      console.log("2. Manage Blacklist");
      console.log("3. Manage Whitelist");
      console.log("4. Run Detection");
      console.log("5. Review Reports");
      console.log("6. Analytics");
      console.log("7. Audit Logs");
      console.log("8. Admin Config");
      console.log("9. View Profile");
      console.log("10. Logout");
      return;
    } else {
      console.log("1. Check Email");
      console.log("2. Check Message");
      console.log("3. Check Number");
      console.log("4. Check URL");
      console.log("5. Check Payment ID");
      console.log("6. Reports");
      if (role === UserRole.Analyst) {
        console.log("7. Blacklist");
      } else {
        console.log("7. Check History");
      }
    }

    console.log("8. View Profile");
    console.log("9. Logout");
  }

  private async handleChoice(choice: string, user: UserProfile): Promise<boolean> {
    try {
      if (
        (user.role === UserRole.Admin && choice === "10") ||
        (user.role !== UserRole.Admin && choice === "9")
      ) {
        this.authService.logout();
        console.log("Logged out.");
        return false;
      }

      if (
        (user.role === UserRole.Admin && choice === "9") ||
        (user.role !== UserRole.Admin && choice === "8")
      ) {
        await this.showProfile();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "8") {
        await this.adminConfigScreens.open();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "1") {
        await this.manageUsers();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "2") {
        await this.sourceListScreens.manageList(ListKind.Blacklist);
        return true;
      }

      if (user.role === UserRole.Admin && choice === "3") {
        await this.sourceListScreens.manageList(ListKind.Whitelist);
        return true;
      }

      if (user.role === UserRole.Analyst && choice === "7") {
        await this.sourceListScreens.manageAnalystBlacklist();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "4") {
        await this.detectionScreens.runSelectedCheck();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "5") {
        await this.reportScreens.reviewPendingReports();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "6") {
        await this.analyticsScreens.open();
        return true;
      }

      if (user.role === UserRole.Admin && choice === "7") {
        this.auditScreens.showLogs();
        return true;
      }

      if (user.role === UserRole.User && choice === "7") {
        this.checkHistoryScreens.showOwnHistory();
        return true;
      }

      if (user.role !== UserRole.Admin && choice === "6") {
        await this.reportScreens.open(user.role);
        return true;
      }

      if (user.role !== UserRole.Admin && choice === "1") {
        await this.emailCheckScreens.checkEmail();
        return true;
      }
      if (user.role !== UserRole.Admin && choice === "2") {
        await this.messageCheckScreens.checkMessage();
        return true;
      }
      if (user.role !== UserRole.Admin && choice === "3") {
        await this.phoneCheckScreens.checkNumber();
        return true;
      }
      if (user.role !== UserRole.Admin && choice === "4") {
        await this.urlCheckScreens.checkUrl();
        return true;
      }
      if (user.role !== UserRole.Admin && choice === "5") {
        await this.paymentIdCheckScreens.checkPaymentId();
        return true;
      }

      console.log("Please enter a valid menu option.");
      return true;
    } catch (error) {
      const message =
        error instanceof AppError ? error.message : "The request could not be completed.";
      console.log(message);
      return this.sessions.isActive();
    }
  }

  private async showProfile(): Promise<void> {
    const profile = this.sessions.requireUser();
    console.log(`User ID: ${profile.id}`);
    console.log(`Name: ${profile.name}`);
    console.log(`Email: ${profile.email}`);
    console.log(`Role: ${profile.role}`);

    const nextName = (await this.prompt.ask("Update name (leave blank to keep): ")).trim();
    if (nextName === "") {
      return;
    }

    const updatedProfile = this.authService.updateProfileName(nextName);
    console.log(`Profile updated. Name: ${updatedProfile.name}`);
  }

  private async manageUsers(): Promise<void> {
    const users = this.userManagement.listUsers();
    for (const listedUser of users) {
      console.log(
        `${listedUser.id} | ${listedUser.name} | ${listedUser.email} | ${listedUser.role}`
      );
    }

    const userId = (await this.prompt.ask("Enter user ID to change role: ")).trim();
    if (userId === "") {
      return;
    }

    const roleInput = (await this.prompt.ask("Enter role (ADMIN, ANALYST, USER): "))
      .trim()
      .toUpperCase();
    const updatedUser = this.userManagement.changeRole(userId, parseUserRole(roleInput));
    console.log(`Updated ${updatedUser.id} to ${updatedUser.role}.`);
  }
}
