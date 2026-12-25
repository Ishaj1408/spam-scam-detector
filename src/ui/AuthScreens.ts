import { AppError } from "../errors/AppError";
import { UserProfile } from "../models/UserAccount";
import { AuthService } from "../services/AuthService";
import { ConsolePrompt } from "./ConsolePrompt";

export class AuthScreens {
  public constructor(
    private readonly prompt: ConsolePrompt,
    private readonly authService: AuthService
  ) {}

  public async signUp(): Promise<void> {
    console.log("--- Sign Up ---");
    const name = await this.prompt.ask("Enter Name: ");
    const email = await this.prompt.ask("Enter Email: ");
    const password = await this.prompt.ask("Enter Password: ");

    try {
      const user = this.authService.register(name, email, password);
      console.log(`User registered successfully. User ID: ${user.id}`);
    } catch (error) {
      this.printError(error);
    }
  }

  public async login(): Promise<UserProfile | undefined> {
    console.log("--- Login ---");
    const email = await this.prompt.ask("Enter Email: ");
    const password = await this.prompt.ask("Enter Password: ");

    try {
      const user = this.authService.login(email, password);
      console.log(`Welcome, ${user.name}. Role: ${user.role}`);
      return user;
    } catch (error) {
      this.printError(error);
      return undefined;
    }
  }

  private printError(error: unknown): void {
    const message =
      error instanceof AppError ? error.message : "The request could not be completed.";
    console.log(message);
  }
}
