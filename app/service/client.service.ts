import { SamedayClient } from "app/lib/sameday/client";
import { SettingsService } from "app/service/settings.service";

// Create Sameday client
export const createSamedayClient = async (shop: string) => {
    const settingsService = new SettingsService(shop);
    const settings = await settingsService.getSettings();

    if (!settings) {
        throw new Error("Sameday API settings not found. Please configure the API in the app settings.");
    }

    return new SamedayClient(
        settings.username,
        settings.password,
        process.env.SAME_DAY_API_URL || 'https://sameday-api.demo.zitec.com',
        'Shopify App',
        '1.0.0',
        shop
    );
};
