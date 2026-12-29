import { ListKind } from "../../src/models/ListKind";
import { SourceType } from "../../src/models/SourceType";
import { UserRole } from "../../src/models/UserRole";
import { AuthTestContext } from "../helpers/AuthTestContext";
import { createConsoleApp } from "../helpers/ConsoleAppHarness";

describe("ConsoleApp", () => {
  it("shows the main menu and exits when the user chooses 3", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, ["3"]);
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
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "4",
      "1",
      "support@paypa1-secure.com",
      "Your account is suspended",
      "Click http://bit.ly/x9Kd to verify now or lose access.",
      "",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("--- Check Email ---");
      expect(logSpy).toHaveBeenCalledWith("Extracted links:");
      expect(logSpy).toHaveBeenCalledWith("http://bit.ly/x9Kd");
      expect(logSpy).toHaveBeenCalledWith("Analyzing...");
      expect(logSpy).toHaveBeenCalledWith("Risk Score : 98 / 100");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SCAM");
      expect(logSpy).toHaveBeenCalledWith("[+30] Look-alike domain (paypa1 vs paypal)");
      expect(logSpy).toHaveBeenCalledWith("[+25] Shortened URL detected (http://bit.ly/x9Kd)");
      expect(logSpy).toHaveBeenCalledWith("[+10] Insecure HTTP URL (http://bit.ly/x9Kd)");
      expect(logSpy).toHaveBeenCalledWith("[+20] Urgency language");
      expect(logSpy).toHaveBeenCalledWith("[+13] Account threat wording");
      expect(logSpy).toHaveBeenCalledWith("5 rule(s) triggered. Score 98.");
      expect(logSpy).toHaveBeenCalledWith(
        "AI assistant unavailable. Showing rule-based results."
      );
      expect(logSpy).toHaveBeenCalledWith("AI Explanation:");
      expect(logSpy).toHaveBeenCalledWith("--- AI Review Assistant ---");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user check an email from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "1",
      "not-an-email",
      "support@paypa1-secure.com",
      "Your account is suspended",
      "Click http://bit.ly/x9Kd to verify now or lose access.",
      "",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("1. Check Email");
      expect(logSpy).toHaveBeenCalledWith("Sender must be a valid email address.");
      expect(logSpy).toHaveBeenCalledWith("Extracted links:");
      expect(logSpy).toHaveBeenCalledWith("http://bit.ly/x9Kd");
      expect(logSpy).toHaveBeenCalledWith("Risk Score : 98 / 100");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SCAM");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user check a message from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "2",
      "",
      "You have won a lottery prize. Send your OTP immediately.",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("2. Check Message");
      expect(logSpy).toHaveBeenCalledWith("--- Check Message ---");
      expect(logSpy).toHaveBeenCalledWith("Message text is required.");
      expect(logSpy).toHaveBeenCalledWith("Extracted links:");
      expect(logSpy).toHaveBeenCalledWith("Extracted numbers:");
      expect(logSpy).toHaveBeenCalledWith("None");
      expect(logSpy).toHaveBeenCalledWith("Risk Score : 70 / 100");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SPAM");
      expect(logSpy).toHaveBeenCalledWith("[+20] Lottery or prize language");
      expect(logSpy).toHaveBeenCalledWith("[+30] OTP or PIN request");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user check a number from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "3",
      "12345",
      "+91 90000 00000",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("3. Check Number");
      expect(logSpy).toHaveBeenCalledWith("--- Check Number ---");
      expect(logSpy).toHaveBeenCalledWith(
        "Number must contain 10 to 15 digits and may include +, spaces, or hyphens."
      );
      expect(logSpy).toHaveBeenCalledWith("[+70] Blacklisted number (+91 90000 00000)");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SPAM");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user check a URL from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "4",
      "not-a-url",
      "http://paypa1-secure.xyz/login",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("4. Check URL");
      expect(logSpy).toHaveBeenCalledWith("--- Check URL ---");
      expect(logSpy).toHaveBeenCalledWith(
        "URL must start with http:// or https:// and include a valid domain or IP address."
      );
      expect(logSpy).toHaveBeenCalledWith("Risk Score : 60 / 100");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SUSPICIOUS");
      expect(logSpy).toHaveBeenCalledWith("[+30] Look-alike domain (paypa1 vs paypal)");
      expect(logSpy).toHaveBeenCalledWith("[+20] Suspicious TLD (xyz)");
      expect(logSpy).toHaveBeenCalledWith(
        "[+10] Insecure HTTP URL (http://paypa1-secure.xyz/login)"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user check a payment ID from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "5",
      "not-a-payment-id",
      "refund.support@upi",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("5. Check Payment ID");
      expect(logSpy).toHaveBeenCalledWith("--- Check Payment ID ---");
      expect(logSpy).toHaveBeenCalledWith(
        "Payment ID must look like name@bank, using letters, numbers, dots, hyphens, or underscores."
      );
      expect(logSpy).toHaveBeenCalledWith("Risk Score : 25 / 100");
      expect(logSpy).toHaveBeenCalledWith("Verdict    : SAFE");
      expect(logSpy).toHaveBeenCalledWith(
        "[+25] Suspicious payment ID pattern (refund.support@upi)"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user submit a scam report from the user menu", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "6",
      "1",
      "PHONE",
      "12345",
      "+91 90000 00000",
      "Asked for OTP",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("6. Reports");
      expect(logSpy).toHaveBeenCalledWith("--- Report Scam ---");
      expect(logSpy).toHaveBeenCalledWith(
        "Report value does not match the selected type."
      );
      expect(logSpy).toHaveBeenCalledWith(
        "Report submitted. Report ID: RPT-1001. Status: PENDING"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("shows unread high-risk notifications after login", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "1",
      "support@paypa1-secure.com",
      "Your account is suspended",
      "Click http://bit.ly/x9Kd to verify now or lose access.",
      "",
      "9",
      "1",
      "meenakshi@test.com",
      "Password1",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("Unread alerts");
      expect(logSpy).toHaveBeenCalledWith(
        "HIGH_RISK | CHECK | High-risk detection needs attention."
      );
      expect(
        logSpy.mock.calls.filter(
          (call) =>
            call[0] === "HIGH_RISK | CHECK | High-risk detection needs attention."
        )
      ).toHaveLength(1);
      expect(logSpy).not.toHaveBeenCalledWith("--- Unread Notifications ---");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user view saved check history", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "1",
      "support@paypa1-secure.com",
      "Your account is suspended",
      "Click http://bit.ly/x9Kd to verify now or lose access.",
      "",
      "7",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("7. Check History");
      expect(logSpy).toHaveBeenCalledWith("--- Check History ---");
      expect(logSpy).toHaveBeenCalledWith(
        "CHK-1001 | EMAIL | support@paypa1-secure.com | SCAM | 98 | PHISHING"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets an analyst view their own check history", async () => {
    const context = new AuthTestContext();
    const analyst = context.authService.register(
      "Asha",
      "asha@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(analyst.id, UserRole.Analyst);
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "asha@test.com",
      "Password1",
      "10",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("10. Check History");
      expect(logSpy).toHaveBeenCalledWith("--- Check History ---");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets an admin view audit logs", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "7",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("7. Audit Logs");
      expect(logSpy).toHaveBeenCalledWith("--- Audit Logs ---");
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining("LOGIN")
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("shows the user dashboard after login", async () => {
    const context = new AuthTestContext();
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.logout();

    const consoleApp = createConsoleApp(context, [
      "1",
      "meenakshi@test.com",
      "Password1",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("--- USER DASHBOARD ---");
      expect(logSpy).toHaveBeenCalledWith("Recent checks and verdicts");
      expect(logSpy).toHaveBeenCalledWith("Reports submitted");
      expect(logSpy).toHaveBeenCalledWith("Unread alerts");
      expect(logSpy).not.toHaveBeenCalledWith("--- Unread Notifications ---");
      expect(logSpy).toHaveBeenCalledWith("Quick actions");
      expect(logSpy).toHaveBeenCalledWith("1. Check Email");
      expect(logSpy).toHaveBeenCalledWith("5. Check Payment ID");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("shows the admin dashboard after login", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("--- ADMIN DASHBOARD ---");
      expect(logSpy).toHaveBeenCalledWith("Reports pending review");
      expect(logSpy).toHaveBeenCalledWith("High-risk detections today");
      expect(logSpy).toHaveBeenCalledWith("Newly blacklisted sources");
      expect(logSpy).toHaveBeenCalledWith("Top scam categories this week");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets an admin view detection rules from admin config", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "8",
      "1",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("8. Admin Config");
      expect(logSpy).toHaveBeenCalledWith("--- Admin Config ---");
      expect(logSpy).toHaveBeenCalledWith(
        "lookalike-domain | Look-alike domain | ENABLED | 30"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("rejects a blank rule weight in admin config", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "8",
      "3",
      "lookalike-domain",
      "",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("Rule weight is required.");
      expect(logSpy).not.toHaveBeenCalledWith("lookalike-domain weight is now 0.");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });
});
