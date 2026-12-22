import { AppError } from "../errors/AppError";

export class LookupResult<T> {
  private constructor(
    public readonly found: boolean,
    private readonly value: T | undefined
  ) {}

  public static hit<T>(value: T): LookupResult<T> {
    return new LookupResult(true, value);
  }

  public static miss<T>(): LookupResult<T> {
    return new LookupResult<T>(false, undefined);
  }

  public getValue(): T {
    if (!this.found || this.value === undefined) {
      throw new AppError("The requested record was not found.");
    }

    return this.value;
  }
}
