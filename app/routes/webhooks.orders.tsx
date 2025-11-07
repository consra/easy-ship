import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";
import { boss, QUEUE_NAMES } from "../services/queue.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  console.log("Webhook action triggered");
  const { payload, topic, shop } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  switch (topic) {
    case 'ORDERS_CREATE':
      console.log("Processing ORDERS_CREATE webhook...");
      // Get shop settings
      const settings = await prisma.samedaySettings.findUnique({
        where: { shop }
      });

      if (!settings) {
        console.error(`No Sameday settings found for shop: ${shop}`);
        return new Response("No settings found", { status: 400 });
      }

      await boss.send(QUEUE_NAMES.GENERATE_ORDER, {
        shop,
        order: payload,
        settings,
        topic: 'order'
      }, {
        retryLimit: 3,
      });

      break;

    default:
      console.log(`Unhandled topic: ${topic}`);
      break;
  }

  return new Response();
};