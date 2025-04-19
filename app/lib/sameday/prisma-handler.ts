import { SettingsService } from "app/service/settings.service";

export class PrismaPersistentDataHandler {
  private settingsService: SettingsService;

  constructor(shop: string) {
    this.settingsService = new SettingsService(shop);
  }

  async get(): Promise<{ token: string | null, expires: string | null }> {
    const settings = await this.settingsService.getSettings();
    return { token: settings?.token, expires: settings?.expires}
  }

  async set(token: string, expires: string): Promise<void> {
    const settings = await this.settingsService.getSettings() || {};
    await this.settingsService.upsertSettings({
      ...settings,
      token,
      expires
    });
  }

  async clear(): Promise<void> {
    const settings = await this.settingsService.getSettings() || {};
    await this.settingsService.upsertSettings({
      ...settings,
      token: null,
      expires: null
    });
  }
}
