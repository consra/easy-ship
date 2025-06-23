import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "app/shopify.server";
import { prisma } from "app/db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const { pickupPointId, shopifyLocationId } = await request.json();

    if (!pickupPointId || !shopifyLocationId) {
      return json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Update the pickup point in the database
    await prisma.pickupPoint.update({
      where: { id: pickupPointId },
      data: { shopifyLocationId }
    });

    return json({ success: true });
  } catch (error) {
    console.error('Error updating pickup point location:', error);
    return json({ error: 'Failed to update location' }, { status: 500 });
  }
}; 