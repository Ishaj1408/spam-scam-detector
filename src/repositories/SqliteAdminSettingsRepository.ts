import { AdminSettingsRepository } from "./AdminSettingsRepository";
import { SqliteDatabase } from "./SqliteDatabase";

export class SqliteAdminSettingsRepository implements AdminSettingsRepository {
  public constructor(private readonly database: SqliteDatabase) {}

  public get(settingKey: string): string {
    const row = this.database
      .getConnection()
      .prepare("SELECT setting_value FROM admin_settings WHERE setting_key = ?")
      .get(settingKey) as { setting_value: string } | undefined;

    return row?.setting_value ?? "";
  }

  public save(settingKey: string, settingValue: string): void {
    this.database
      .getConnection()
      .prepare(
        `INSERT INTO admin_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value`
      )
      .run(settingKey, settingValue);
  }
}
