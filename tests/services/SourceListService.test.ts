import { AppError } from "../../src/errors/AppError";
import { ListKind } from "../../src/models/ListKind";
import { SourceMatchStatus } from "../../src/models/SourceMatchStatus";
import { SourceType } from "../../src/models/SourceType";
import { UserRole } from "../../src/models/UserRole";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("SourceListService", () => {
  let context: AuthTestContext;

  beforeEach(() => {
    context = new AuthTestContext();
  });

  afterEach(() => {
    context.close();
  });

  it("lets an admin add a blacklist entry and find it", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");

    const entry = context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Phone,
      "+91 90000 00000",
      "Reported scam number"
    );

    expect(entry.id).toBe("LST-1001");
    expect(entry.value).toBe("919000000000");
    expect(
      context.sourceLists.checkSource(SourceType.Phone, "+91 90000 00000")
    ).toBe(SourceMatchStatus.Blacklisted);
    expect(
      context.sourceLists.checkSource(SourceType.Phone, "919000000000")
    ).toBe(SourceMatchStatus.Blacklisted);
  });

  it("lets an admin whitelist a trusted domain", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");

    context.sourceLists.addEntry(
      ListKind.Whitelist,
      SourceType.Domain,
      "PayPal.com",
      "Trusted brand"
    );

    expect(context.sourceLists.checkSource(SourceType.Domain, "paypal.com")).toBe(
      SourceMatchStatus.Whitelisted
    );
  });

  it("rejects a source that is already listed", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Email,
      "scam@example.com",
      "Phishing sender"
    );

    expect(() =>
      context.sourceLists.addEntry(
        ListKind.Whitelist,
        SourceType.Email,
        "scam@example.com",
        "Trusted"
      )
    ).toThrow(AppError);
  });

  it("lets an analyst add to the blacklist but not the whitelist", () => {
    const analyst = context.authService.register(
      "Analyst User",
      "analyst@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(analyst.id, UserRole.Analyst);
    context.authService.logout();
    context.authService.login("analyst@test.com", "Password1");

    const entry = context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Url,
      "http://bit.ly/x9Kd",
      "Shortened scam link"
    );

    expect(entry.listKind).toBe(ListKind.Blacklist);
    expect(() =>
      context.sourceLists.addEntry(
        ListKind.Whitelist,
        SourceType.Domain,
        "paypal.com",
        "Trusted"
      )
    ).toThrow(AppError);
  });

  it("blocks a regular user from changing lists", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() =>
      context.sourceLists.addEntry(
        ListKind.Blacklist,
        SourceType.PaymentId,
        "refund.support@upi",
        "Suspicious handle"
      )
    ).toThrow(AppError);
  });

  it("lets an admin remove a blacklist entry", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    const entry = context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Email,
      "scam@example.com",
      "Phishing sender"
    );

    context.sourceLists.removeEntry(ListKind.Blacklist, entry.id);

    expect(context.sourceLists.listEntries(ListKind.Blacklist)).toEqual([]);
    expect(
      context.sourceLists.checkSource(SourceType.Email, "scam@example.com")
    ).toBe(SourceMatchStatus.Unknown);
  });

  it("blocks an analyst from removing a blacklist entry", () => {
    const analyst = context.authService.register(
      "Analyst User",
      "analyst@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(analyst.id, UserRole.Analyst);
    const entry = context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Email,
      "scam@example.com",
      "Phishing sender"
    );
    context.authService.logout();
    context.authService.login("analyst@test.com", "Password1");

    expect(() =>
      context.sourceLists.removeEntry(ListKind.Blacklist, entry.id)
    ).toThrow("Only an admin can manage the blacklist.");
  });

  it("blocks an analyst from viewing the whitelist", () => {
    const analyst = context.authService.register(
      "Analyst User",
      "analyst@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(analyst.id, UserRole.Analyst);
    context.authService.logout();
    context.authService.login("analyst@test.com", "Password1");

    expect(() => context.sourceLists.listEntries(ListKind.Whitelist)).toThrow(
      "You do not have permission to view this list."
    );
  });

  it("blocks a regular user from viewing lists", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => context.sourceLists.listEntries(ListKind.Blacklist)).toThrow(
      "You do not have permission to view this list."
    );
    expect(() => context.sourceLists.listEntries(ListKind.Whitelist)).toThrow(
      "You do not have permission to view this list."
    );
  });

  it("requires a login before checking whether a source is listed", () => {
    expect(() =>
      context.sourceLists.checkSource(SourceType.Email, "scam@example.com")
    ).toThrow("Your session has expired. Please log in again.");
  });

  it("lowercases only the URL scheme and host", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");

    const entry = context.sourceLists.addEntry(
      ListKind.Blacklist,
      SourceType.Url,
      "HTTP://Bit.ly/x9Kd",
      "Shortened scam link"
    );

    expect(entry.value).toBe("http://bit.ly/x9Kd");
    expect(
      context.sourceLists.checkSource(SourceType.Url, "http://BIT.ly/x9Kd")
    ).toBe(SourceMatchStatus.Blacklisted);
    expect(
      context.sourceLists.checkSource(SourceType.Url, "http://bit.ly/x9kd")
    ).toBe(SourceMatchStatus.Unknown);
  });
});
