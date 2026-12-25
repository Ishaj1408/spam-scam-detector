import { UserProfile } from "../../src/models/UserAccount";
import { UserRole } from "../../src/models/UserRole";
import { SessionService } from "../../src/services/SessionService";

describe("SessionService", () => {
  it("expires a session after the configured timeout", () => {
    let now = new Date("2026-12-22T00:00:00.000Z");
    const sessions = new SessionService(15, () => now);
    sessions.start(
      new UserProfile("USR-1001", "Meenakshi", "meenakshi@test.com", UserRole.User)
    );

    now = new Date("2026-12-22T00:16:00.000Z");

    expect(sessions.isActive()).toBe(false);
  });
});
