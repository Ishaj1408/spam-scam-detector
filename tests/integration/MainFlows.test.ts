import { AuthTestContext } from "../helpers/AuthTestContext";
import { createConsoleApp } from "../helpers/ConsoleAppHarness";

describe("Main console flows", () => {
  it("registers a user, rejects invalid menu input, and logs out", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "2",
      "Meenakshi",
      "meenakshi@test.com",
      "Password1",
      "1",
      "meenakshi@test.com",
      "Password1",
      "99",
      "9",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith(
        "User registered successfully. User ID: USR-1001"
      );
      expect(logSpy).toHaveBeenCalledWith("--- USER DASHBOARD ---");
      expect(logSpy).toHaveBeenCalledWith("Please enter a valid menu option.");
      expect(logSpy).toHaveBeenCalledWith("Logged out.");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets a user report a number and an admin confirm it onto the blacklist", async () => {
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
      "+91 90000 00000",
      "Asked for OTP",
      "9",
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "5",
      "RPT-1001",
      "C",
      "4",
      "3",
      "+91 90000 00000",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith(
        "Report submitted. Report ID: RPT-1001. Status: PENDING"
      );
      expect(logSpy).toHaveBeenCalledWith(
        "Report RPT-1001 confirmed and added to the blacklist."
      );
      expect(logSpy).toHaveBeenCalledWith(
        "[+70] Blacklisted number (+91 90000 00000)"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets an admin review verdict counts after a saved check", async () => {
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
      "6",
      "3",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith("--- Analytics ---");
      expect(logSpy).toHaveBeenCalledWith("--- Verdict counts ---");
      expect(logSpy).toHaveBeenCalledWith("SCAM | 1");
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });

  it("lets an admin add a whitelist entry from the admin menu", async () => {
    const context = new AuthTestContext();
    const consoleApp = createConsoleApp(context, [
      "1",
      "admin@spamscam.local",
      "Admin1234",
      "3",
      "1",
      "EMAIL",
      "safe@company.com",
      "Trusted sender",
      "10",
      "3",
    ]);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    try {
      await consoleApp.start();

      expect(logSpy).toHaveBeenCalledWith(
        "Added safe@company.com to the whitelist. ID: LST-1001"
      );
    } finally {
      logSpy.mockRestore();
      context.close();
    }
  });
});
