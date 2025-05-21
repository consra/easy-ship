import { SettingsService } from "app/service/settings.service";

export class PrismaPersistentDataHandler {
  private settingsService: SettingsService;

  constructor(shop: string) {
    this.settingsService = new SettingsService(shop);
  }

  async get(): Promise<{ token: string | null, expires: Date | null }> {
    const settings = await this.settingsService.getSettings();
    return { token: settings?.token ?? null, expires: settings?.expires ?? null }
  }

  async set(token: string, expires: Date): Promise<void> {
    const settings = await this.settingsService.getSettings();
    if (!settings) throw new Error('Settings not found');
    
    await this.settingsService.upsertSettings({
      ...settings,
      token,
      expires
    });
  }

  async clear(): Promise<void> {
    const settings = await this.settingsService.getSettings();
    if (!settings) throw new Error('Settings not found');
    
    await this.settingsService.upsertSettings({
      ...settings,
      token: undefined,
      expires: undefined
    });
  }
}
