import { AppError } from "../../src/errors/AppError";
import { UserRole } from "../../src/models/UserRole";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("AuthService", () => {
  let context: AuthTestContext;

  beforeEach(() => {
    context = new AuthTestContext();
  });

  afterEach(() => {
    context.close();
  });

  it("registers a user with a generated ID and USER role", () => {
    const profile = context.authService.register(
      "Meenakshi",
      "meenakshi@test.com",
      "Password1"
    );

    expect(profile.id).toBe("USR-1001");
    expect(profile.role).toBe(UserRole.User);
    expect(profile.email).toBe("meenakshi@test.com");
  });

  it("does not consume a user ID when registration details are invalid", () => {
    expect(() =>
      context.authService.register("A", "bad-email", "short")
    ).toThrow(AppError);

    const profile = context.authService.register(
      "Meenakshi",
      "meenakshi@test.com",
      "Password1"
    );

    expect(profile.id).toBe("USR-1001");
  });

  it("rejects an invalid email and a weak password", () => {
    expect(() =>
      context.authService.register("Meenakshi", "bad-email", "Password1")
    ).toThrow("Email must be valid.");
    expect(() =>
      context.authService.register("Meenakshi", "meenakshi@test.com", "password")
    ).toThrow(
      "Password must be at least 8 characters and include letters and numbers."
    );
  });

  it("rejects a duplicate email without consuming a user ID", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");

    expect(() =>
      context.authService.register("Other", "meenakshi@test.com", "Password1")
    ).toThrow(AppError);

    const secondUser = context.authService.register(
      "Second User",
      "second@test.com",
      "Password1"
    );
    expect(secondUser.id).toBe("USR-1002");
  });

  it("logs in with a valid password and starts a session", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");

    const profile = context.authService.login("meenakshi@test.com", "Password1");

    expect(profile.name).toBe("Meenakshi");
    expect(context.sessions.isActive()).toBe(true);
  });

  it("locks the account after 3 failed login attempts", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");

    expect(() =>
      context.authService.login("meenakshi@test.com", "WrongPass1")
    ).toThrow(AppError);
    expect(() =>
      context.authService.login("meenakshi@test.com", "WrongPass1")
    ).toThrow(AppError);
    expect(() =>
      context.authService.login("meenakshi@test.com", "WrongPass1")
    ).toThrow(AppError);
    expect(() =>
      context.authService.login("meenakshi@test.com", "WrongPass1")
    ).toThrow("Invalid email or password.");
    expect(() =>
      context.authService.login("meenakshi@test.com", "Password1")
    ).toThrow("Account is locked for 5 minutes after 3 failed login attempts.");
  });

  it("allows login again after the lockout window ends", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(() =>
        context.authService.login("meenakshi@test.com", "WrongPass1")
      ).toThrow(AppError);
    }

    context.now = new Date("2026-12-22T00:06:00.000Z");
    const profile = context.authService.login("meenakshi@test.com", "Password1");

    expect(profile.email).toBe("meenakshi@test.com");
  });

  it("resets the failed login count after the lockout window ends", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(() =>
        context.authService.login("meenakshi@test.com", "WrongPass1")
      ).toThrow(AppError);
    }

    context.now = new Date("2026-12-22T00:06:00.000Z");
    expect(() =>
      context.authService.login("meenakshi@test.com", "WrongPass1")
    ).toThrow("Invalid email or password.");

    const storedUser = context.users.findByEmail("meenakshi@test.com").getValue();
    expect(storedUser.failedLoginCount).toBe(1);
    expect(storedUser.lockedUntil).toBe("");
  });

  it("stores a salted hash instead of the plain password", () => {
    context.authService.register("Meenakshi", "meenakshi@test.com", "Password1");
    const storedUser = context.users.findByEmail("meenakshi@test.com").getValue();

    expect(storedUser.passwordHash).not.toBe("Password1");
    expect(storedUser.passwordHash).toContain(":");
  });
});
