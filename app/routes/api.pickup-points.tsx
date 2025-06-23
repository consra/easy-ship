import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { SamedayGetPickupPointsRequest } from "app/lib/sameday/requests/pickup-points";
import { createSamedayClient } from "app/service/client.service";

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

// Filter active pickup points
const filterActivePickupPoints = (points: any[]) => {
  return points.filter((point: any) => point.status === true);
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
    
    // Create Sameday client
    const client = await createSamedayClient(shop!);
    
    // Create and send request for pickup points
    const pickupPointsRequest = new SamedayGetPickupPointsRequest();
    const response = await client.getPickupPoints(pickupPointsRequest);

    // Filter pickup points
    const pickupPoints = response.getPickupPoints();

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
