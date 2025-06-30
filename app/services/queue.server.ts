import PgBoss from 'pg-boss';
import { prisma } from '../db.server';

const databaseUrl = process.env.DATABASE_URL as string | "postgres://easy-ship:easy-ship@localhost:5432/easy-ship";
const boss = new PgBoss(databaseUrl);

boss.on('error', error => console.error('pg-boss error:', error));

export const QUEUE_NAMES = {
  GENERATE_ORDER: 'generate-order'
}

const formatAddress = (address: any) => {
  if (!address) return 'No address available.';

  const parts = [
    address.name,
    address.address1,
    address.zip,
    address.city,
    address.province,
    address.country,
    address.country_code ? `(${address.country_code})` : null
  ];

  return parts.filter(Boolean).join(', ');
}

export const startQueue = async () => {
  try {
    await boss.start();
    console.log('Queue started successfully 🍀');

    if (!(await boss.getQueueSize(QUEUE_NAMES.GENERATE_ORDER))) {
      await boss.createQueue(QUEUE_NAMES.GENERATE_ORDER);
    }

    // Register workers
    boss.work(QUEUE_NAMES.GENERATE_ORDER, async (jobs) => {
      const job = jobs[0];
      const { shop, order } = job.data;

      try {
        console.log(`>>>>>>>>>>>>>>>>>>>>>>>>> 🚀 Processing order ${order.id} for shop ⚪️ ${shop} ⚪️.........`);
        console.log('▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒');
        console.log(order);


        // Get shop settings
        const settings = await prisma.samedaySettings.findUnique({
          where: { shop }
        });

        if (!settings?.token) {
          console.error(`No Sameday settings found for shop: ${shop}`);
          return;
        }

        // TODO: Implement order processing logic
        // 429 retry

        // Save order to database
        await prisma.orderAwb.create({
          data: {
            orderId: `${order.id}`,
            shop,
            currency: order.currency,
            name: order.name,
            number: `${order.number}`,
            totalPrice: order.total_price,
            totalWeight: `${order.total_weight}`,
            customerName: `${order.customer.id}`,
            customerAddress: formatAddress(order.billing_address),
            isFulfilled: order.fulfillment_status ?? false,
            financialStatus: order.financial_status,
            awbNumber: '',
            awbPdf: '',
          }
        });

        console.log('▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒');
        console.log('<<<<<<<<<<<<<<<<<<<<<<<<< ✅ Done!');
      } catch (error) {
        console.error(`🔴 Error processing order ${order.id}: `, error);
        throw error; // This will cause the job to be retried
      }
    });
  } catch (error) {
    console.error('🔴 Error starting queue: ', error);
    throw error;
  }
}

export { boss };
