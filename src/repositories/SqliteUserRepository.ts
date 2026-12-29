import { AppError } from "../errors/AppError";
import { LookupResult } from "../models/LookupResult";
import { UserAccount } from "../models/UserAccount";
import { parseUserRole, UserRole } from "../models/UserRole";
import { SqliteDatabase } from "./SqliteDatabase";
import { UserRepository } from "./UserRepository";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  failed_login_count: number;
  locked_until: string;
  created_at: string;
}

export class SqliteUserRepository implements UserRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public findByEmail(email: string): LookupResult<UserAccount> {
    const row = this.database
      .getConnection()
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(email.trim().toLowerCase()) as UserRow | undefined;

    return row ? LookupResult.hit(this.toAccount(row)) : LookupResult.miss();
  }

  public findById(userId: string): LookupResult<UserAccount> {
    const row = this.database
      .getConnection()
      .prepare("SELECT * FROM users WHERE id = ?")
      .get(userId) as UserRow | undefined;

    return row ? LookupResult.hit(this.toAccount(row)) : LookupResult.miss();
  }

  public listAll(): UserAccount[] {
    const rows = this.database
      .getConnection()
      .prepare("SELECT * FROM users ORDER BY id")
      .all() as UserRow[];

    return rows.map((row) => this.toAccount(row));
  }

  public listIdsByRoles(roles: UserRole[], limit: number): string[] {
    if (roles.length === 0) {
      return [];
    }

    const placeholders = roles.map(() => "?").join(", ");
    const rows = this.database
      .getConnection()
      .prepare(
        `SELECT id FROM users WHERE role IN (${placeholders}) ORDER BY id LIMIT ?`
      )
      .all(...roles, limit) as Array<{ id: string }>;

    return rows.map((row) => row.id);
  }

  public save(user: UserAccount): void {
    try {
      this.database
        .getConnection()
        .prepare(
          `INSERT INTO users (
            id, name, email, password_hash, role,
            failed_login_count, locked_until, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          user.id,
          user.name,
          user.email,
          user.passwordHash,
          user.role,
          user.failedLoginCount,
          user.lockedUntil,
          user.createdAt
        );
    } catch (error) {
      throw new AppError(`Could not save user ${user.email}.`, error);
    }
  }

  public update(user: UserAccount): void {
    this.database
      .getConnection()
      .prepare(
        `UPDATE users
         SET name = ?, password_hash = ?, role = ?,
             failed_login_count = ?, locked_until = ?
         WHERE id = ?`
      )
      .run(
        user.name,
        user.passwordHash,
        user.role,
        user.failedLoginCount,
        user.lockedUntil,
        user.id
      );
  }

  public nextUserId(): string {
    const connection = this.database.getConnection();
    const nextId = connection.transaction(() => {
      const counter = connection
        .prepare("SELECT next_value FROM id_counters WHERE name = 'user'")
        .get() as { next_value: number };

      connection
        .prepare("UPDATE id_counters SET next_value = ? WHERE name = 'user'")
        .run(counter.next_value + 1);

      return counter.next_value;
    })();

    return `USR-${nextId}`;
  }

  public countByRole(role: UserRole): number {
    const row = this.database
      .getConnection()
      .prepare("SELECT COUNT(*) AS total FROM users WHERE role = ?")
      .get(role) as { total: number };

    return row.total;
  }

  private toAccount(row: UserRow): UserAccount {
    return new UserAccount(
      row.id,
      row.name,
      row.email,
      row.password_hash,
      parseUserRole(row.role),
      row.failed_login_count,
      row.locked_until,
      row.created_at
    );
  }
}
