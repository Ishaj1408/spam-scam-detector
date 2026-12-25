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
});
