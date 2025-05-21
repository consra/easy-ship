import { prisma } from "app/db.server";

export interface SamedaySettingsInput {
  shop: string;
  username: string;
  password: string;
  token?: string;
  expires?: Date;
}

export class SettingsService {
  private shop: string;

  constructor(shop: string) {
    this.shop = shop;
  }

  /**
   * Get Sameday settings for a specific shop
   */
  async getSettings() {
    return prisma.samedaySettings.findUnique({
      where: { shop: this.shop },
    });
  }

  /**
   * Create or update Sameday settings for a shop
   */
  async upsertSettings(data: SamedaySettingsInput) {
    return prisma.samedaySettings.upsert({
      where: { shop: this.shop },
      update: {
        username: data.username,
        password: data.password,
        token: data.token,
        expires: data.expires,
      },
      create: {
        shop: this.shop,
        username: data.username,
        password: data.password,
        token: data.token,
        expires: data.expires,
        createdAt: new Date(),
        updatedAt: new Date()
      },
    });
  }

  /**
   * Update only the token and its expiration for a shop
   */
  async updateToken(token: string, expires: Date) {
    return prisma.samedaySettings.update({
      where: { shop: this.shop },
      data: {
        token,
        expires,
      },
    });
  }

  /**
   * Delete token for a shop
   */
  async deleteToken() {
    return prisma.samedaySettings.update({
      where: { shop: this.shop },
      data: {
        token: null,
        expires: null,
      },
    });
  }

  /**
   * Delete settings for a shop
   */
  async deleteSettings() {
    return prisma.samedaySettings.delete({
      where: { shop: this.shop },
    });
  }

  /**
   * Check if a shop has valid token (not expired)
   */
  async hasValidToken(): Promise<boolean> {
    const settings = await this.getSettings();
    if (!settings?.token || !settings?.expires) {
      return false;
    }
    return settings.expires > new Date();
  }
}
