import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { SamedayClient } from "app/lib/sameday/client";
import { SamedayGetPickupPointsRequest } from "app/lib/sameday/requests/pickup-points";
import { SettingsService } from "app/service/settings.service";

// CORS headers configuration
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// Error response helper
const createErrorResponse = (error: string) => {
  return json(
    { 
      pickupPoints: [],
      error 
    },
    { headers: corsHeaders }
  );
};

// Success response helper
const createSuccessResponse = (pickupPoints: any[]) => {
  return json(
    { 
      pickupPoints,
      error: null
    },
    { headers: corsHeaders }
  );
};

// Validate shop parameter
const validateShop = (shop: string | null): string | null => {
  if (!shop) {
    return "Shop parameter is required";
  }
  return null;
};

// Get Sameday settings
const getSamedaySettings = async (shop: string) => {
  const settingsService = new SettingsService(shop);
  const settings = await settingsService.getSettings();
  
  if (!settings) {
    throw new Error("Sameday API settings not found. Please configure the API in the app settings.");
  }
  
  return settings;
};

// Create Sameday client
const createSamedayClient = (settings: any, shop: string) => {
  return new SamedayClient(
    settings.username,
    settings.password,
    process.env.SAME_DAY_API_URL || 'http://localhost:5000',
    'Shopify App',
    '1.0.0',
    shop
  );
};

// Transform pickup points data
const transformPickupPoints = (points: any[]) => {
  return points.map((point: any) => ({
    id: point.id,
    samedayId: point.samedayId,
    name: point.name,
    address: point.address,
    city: point.city,
    county: point.county,
    country: point.county,
    status: point.status
  }));
};

// Filter active pickup points
const filterActivePickupPoints = (points: any[]) => {
  return points.filter((point: any) => point.status === 'active');
};

// Main loader function
export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    // Get and validate shop parameter
    const url = new URL(request.url);
    const shop = url.searchParams.get('shop');
    const shopError = validateShop(shop);
    
    if (shopError) {
      return createErrorResponse(shopError);
    }
    
    // Get Sameday settings
    const settings = await getSamedaySettings(shop!);
    
    // Create Sameday client
    const client = createSamedayClient(settings, shop!);
    
    // Create and send request for pickup points
    const pickupPointsRequest = new SamedayGetPickupPointsRequest();
    const response = await client.getPickupPoints(pickupPointsRequest);
    
    // Transform and filter pickup points
    const pickupPoints = transformPickupPoints(response.getPickupPoints());
    const activePickupPoints = filterActivePickupPoints(pickupPoints);
    
    // Return success response
    return createSuccessResponse(activePickupPoints);
  } catch (err: any) {
    console.error('Error fetching pickup points:', err);
    const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching pickup points';
    return createErrorResponse(errorMessage);
  }
};

// Handle OPTIONS requests for CORS preflight
export const action = async ({ request }: LoaderFunctionArgs) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
    });
  }
  return null;
};
