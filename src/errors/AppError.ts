export class AppError extends Error {
  public readonly causeError?: unknown;

  public constructor(message: string, causeError?: unknown) {
    super(message);
    this.name = "AppError";
    this.causeError = causeError;
  }
}
