import { SchemaInitializer } from "../repositories/SchemaInitializer";
import { SqliteDatabase } from "../repositories/SqliteDatabase";
import { AuthService } from "../services/AuthService";
import { EmailCheckService } from "../services/EmailCheckService";
import { MessageCheckService } from "../services/MessageCheckService";
import { PaymentIdCheckService } from "../services/PaymentIdCheckService";
import { PhoneCheckService } from "../services/PhoneCheckService";
import { UrlCheckService } from "../services/UrlCheckService";
import { SessionService } from "../services/SessionService";
import { AnalyticsService } from "../services/AnalyticsService";
import { AuditService } from "../services/AuditService";
import { CheckHistoryService } from "../services/CheckHistoryService";
import { RuntimeSettings } from "../config/RuntimeSettings";
import { AdminConfigService } from "../services/AdminConfigService";
import { DashboardService } from "../services/DashboardService";
import { ExplanationService } from "../services/ExplanationService";
import { NotificationService } from "../services/NotificationService";
import { ReportService } from "../services/ReportService";
import { SourceListService } from "../services/SourceListService";
import { UserManagementService } from "../services/UserManagementService";
import { AnalyticsScreens } from "./AnalyticsScreens";
import { AdminConfigScreens } from "./AdminConfigScreens";
import { AuditScreens } from "./AuditScreens";
import { AuthScreens } from "./AuthScreens";
import { CheckHistoryScreens } from "./CheckHistoryScreens";
import { ConsolePrompt } from "./ConsolePrompt";
import { DashboardScreens } from "./DashboardScreens";
import { DetectionScreens } from "./DetectionScreens";
import { EmailCheckScreens } from "./EmailCheckScreens";
import { MessageCheckScreens } from "./MessageCheckScreens";
import { PaymentIdCheckScreens } from "./PaymentIdCheckScreens";
import { ReportScreens } from "./ReportScreens";
import { PhoneCheckScreens } from "./PhoneCheckScreens";
import { RoleMenu } from "./RoleMenu";
import { SourceListScreens } from "./SourceListScreens";
import { UrlCheckScreens } from "./UrlCheckScreens";

export class ConsoleApp {
  public constructor(
    private readonly database: SqliteDatabase,
    private readonly prompt: ConsolePrompt,
    private readonly authService: AuthService,
    private readonly sessions: SessionService,
    private readonly userManagement: UserManagementService,
    private readonly sourceLists: SourceListService,
    private readonly emailCheckService: EmailCheckService,
    private readonly messageCheckService: MessageCheckService,
    private readonly phoneCheckService: PhoneCheckService,
    private readonly urlCheckService: UrlCheckService,
    private readonly paymentIdCheckService: PaymentIdCheckService,
    private readonly reportService: ReportService,
    private readonly notificationService: NotificationService,
    private readonly explanationService: ExplanationService,
    private readonly checkHistoryService: CheckHistoryService,
    private readonly analyticsService: AnalyticsService,
    private readonly auditService: AuditService,
    private readonly dashboardService: DashboardService,
    private readonly runtimeSettings: RuntimeSettings,
    private readonly adminConfigService: AdminConfigService
  ) {}

  public async start(): Promise<void> {
    this.database.open();
    new SchemaInitializer(this.database).initialize();
    this.runtimeSettings.load();
    this.authService.ensureDefaultAdmin();

    const authScreens = new AuthScreens(this.prompt, this.authService);
    const emailCheckScreens = new EmailCheckScreens(
      this.prompt,
      this.emailCheckService,
      this.explanationService,
      this.checkHistoryService
    );
    const messageCheckScreens = new MessageCheckScreens(
      this.prompt,
      this.messageCheckService,
      this.explanationService,
      this.checkHistoryService
    );
    const phoneCheckScreens = new PhoneCheckScreens(
      this.prompt,
      this.phoneCheckService,
      this.explanationService,
      this.checkHistoryService
    );
    const urlCheckScreens = new UrlCheckScreens(
      this.prompt,
      this.urlCheckService,
      this.explanationService,
      this.checkHistoryService
    );
    const paymentIdCheckScreens = new PaymentIdCheckScreens(
      this.prompt,
      this.paymentIdCheckService,
      this.explanationService,
      this.checkHistoryService
    );
    const analyticsScreens = new AnalyticsScreens(
      this.prompt,
      this.analyticsService
    );
    const reportScreens = new ReportScreens(
      this.prompt,
      this.reportService,
      this.explanationService,
      analyticsScreens
    );
    const roleMenu = new RoleMenu(
      this.prompt,
      this.authService,
      this.sessions,
      this.userManagement,
      new SourceListScreens(this.prompt, this.sourceLists),
      new DetectionScreens(
        this.prompt,
        emailCheckScreens,
        messageCheckScreens,
        phoneCheckScreens,
        urlCheckScreens,
        paymentIdCheckScreens
      ),
      emailCheckScreens,
      messageCheckScreens,
      phoneCheckScreens,
      urlCheckScreens,
      paymentIdCheckScreens,
      reportScreens,
      analyticsScreens,
      new CheckHistoryScreens(this.checkHistoryService),
      new AuditScreens(this.auditService),
      new AdminConfigScreens(this.prompt, this.adminConfigService)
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
          new DashboardScreens(this.dashboardService).showAfterLogin();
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
