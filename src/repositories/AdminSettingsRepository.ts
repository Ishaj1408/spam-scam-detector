export interface AdminSettingsRepository {
  get(settingKey: string): string;
  save(settingKey: string, settingValue: string): void;
}
