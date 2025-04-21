import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";
import { boss, QUEUE_NAMES } from "../services/queue.server";

export const action = async ({ request }: ActionFunctionArgs) => {
    const { payload, topic, shop } = await authenticate.webhook(request);
    console.log(`Received ${topic} webhook for ${shop}`);

    switch (topic) {
        case 'ORDERS_CREATE':
            // Get shop settings
            const settings = await prisma.samedaySettings.findUnique({
                where: { shop }
            });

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