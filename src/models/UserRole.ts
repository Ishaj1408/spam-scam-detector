import { AppError } from "../errors/AppError";

export enum UserRole {
  Admin = "ADMIN",
  Analyst = "ANALYST",
  User = "USER",
}

export function parseUserRole(value: string): UserRole {
  if (value === UserRole.Admin || value === UserRole.Analyst || value === UserRole.User) {
    return value;
  }

  throw new AppError(`Unknown user role: ${value}`);
}
