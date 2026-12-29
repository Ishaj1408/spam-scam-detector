import { LookupResult } from "../models/LookupResult";
import { UserAccount } from "../models/UserAccount";
import { UserRole } from "../models/UserRole";

export interface UserRepository {
  findByEmail(email: string): LookupResult<UserAccount>;
  findById(userId: string): LookupResult<UserAccount>;
  listAll(): UserAccount[];
  listIdsByRoles(roles: UserRole[], limit: number): string[];
  save(user: UserAccount): void;
  update(user: UserAccount): void;
  nextUserId(): string;
  countByRole(role: UserRole): number;
}
