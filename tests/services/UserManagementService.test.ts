import { UserAccount } from "../../src/models/UserAccount";
import { UserRole } from "../../src/models/UserRole";
import { AuthTestContext } from "../helpers/AuthTestContext";

describe("UserManagementService", () => {
  let context: AuthTestContext;

  beforeEach(() => {
    context = new AuthTestContext();
  });

  afterEach(() => {
    context.close();
  });

  it("lets an admin change a user role", () => {
    const registeredUser = context.authService.register(
      "Meenakshi",
      "meenakshi@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");

    const updatedUser = context.userManagement.changeRole(
      registeredUser.id,
      UserRole.Analyst
    );

    expect(updatedUser.role).toBe(UserRole.Analyst);
  });

  it("rejects user listing and role changes from a USER account", () => {
    const registeredUser = context.authService.register(
      "Meenakshi",
      "meenakshi@test.com",
      "Password1"
    );
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => context.userManagement.listUsers()).toThrow(
      "Only an admin can manage user accounts."
    );
    expect(() =>
      context.userManagement.changeRole(registeredUser.id, UserRole.Analyst)
    ).toThrow("Only an admin can manage user accounts.");
  });

  it("rejects user listing and role changes from an ANALYST account", () => {
    const registeredUser = context.authService.register(
      "Meenakshi",
      "meenakshi@test.com",
      "Password1"
    );
    context.authService.login("admin@spamscam.local", "Admin1234");
    context.userManagement.changeRole(registeredUser.id, UserRole.Analyst);
    context.authService.logout();
    context.authService.login("meenakshi@test.com", "Password1");

    expect(() => context.userManagement.listUsers()).toThrow(
      "Only an admin can manage user accounts."
    );
    expect(() =>
      context.userManagement.changeRole(registeredUser.id, UserRole.User)
    ).toThrow("Only an admin can manage user accounts.");
  });

  it("does not demote the last admin account", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");

    expect(() =>
      context.userManagement.changeRole("USR-1000", UserRole.User)
    ).toThrow("The last admin account cannot be demoted.");
  });

  it("reloads the admin role from storage instead of the session snapshot", () => {
    context.authService.login("admin@spamscam.local", "Admin1234");
    const admin = context.users.findById("USR-1000").getValue();
    context.users.update(
      new UserAccount(
        admin.id,
        admin.name,
        admin.email,
        admin.passwordHash,
        UserRole.User,
        admin.failedLoginCount,
        admin.lockedUntil,
        admin.createdAt
      )
    );

    expect(() => context.userManagement.listUsers()).toThrow(
      "Only an admin can manage user accounts."
    );
  });
});
