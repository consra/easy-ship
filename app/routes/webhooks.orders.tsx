import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";
import { boss, QUEUE_NAMES } from "../services/queue.server";
import { SamedayPostAwbRequest } from "app/lib/sameday/requests/post-awb";
import { SamedayClient } from "app/lib/sameday/client";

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

      // Create AWB
      try {
        // Build the AWB request
        const awbRequest = new SamedayPostAwbRequest(
          101, // TODO; get from.... cart?! after it's been selected
          111, // contactPersonId ?!? TODO; get from somewhere I guess
          "LARGE", // Package type
          1, // Package number
          1, // Service ID
          "CLIENT", // AWB payment type
          {
            city: payload.shipping_address.city,
            county: payload.shipping_address.province,
            address: payload.shipping_address.address1,
            name: payload.shipping_address.name,
            phone: payload.shipping_address.phone,
            email: payload.email,
            postalCode: payload.shipping_address.zip,
          },
          [
            {
              weight: 1, // Default weight
              description: "Order package",
            },
          ],
          100, // Insured value
          50, // Cash on delivery amount
          "CLIENT", // COD collector type
          undefined, // Third-party pickup (optional)
          [11, 12], // Service tax IDs (example)
          1000, // Delivery interval service type (example)
          "Order123", // Reference
          "Handle with care", // Observation
          "Price observation", // Price observation
          "Client observation", // Client observation
          undefined, // Locker first mile
          undefined, // Locker last mile
          undefined, // OOH first mile
          undefined, // OOH last mile
          "RON" // Currency
        );

        const client = new SamedayClient(
          process.env.SAMEDAY_USERNAME || "test",
          process.env.SAMEDAY_PASSWORD || "test",
          process.env.SAME_DAY_API_URL || "http://localhost:5001",
          "Shopify App",
          "1.0.0",
          shop
        );

        // send the request to create the AWB
        const response = await client.postAwb(awbRequest);

        console.log("AWB Response:", response);

        // save AWB data to the database ?
        console.log("Attempting to save AWB to database...", response);
        await prisma.orderAwb.create({
          data: {
            shop,
            orderId: payload.id,
            awbNumber: response.getAwbNumber(),
            awbCost: response.getCost(),
            parcels: response.getParcels(),
            awbPdf: response.getPdfLink(),
            status: "Created",
          },
        });
        console.log("AWB successfully saved to database.");
      } catch (error) {
        console.error("Error creating AWB:", error);
      }
      break;

    default:
      console.log(`Unhandled topic: ${topic}`);
      break;
  }

  return new Response();
};