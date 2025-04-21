import PgBoss from 'pg-boss';
import { prisma } from '../db.server';

const databaseUrl = process.env.DATABASE_URL as string | "postgres://easy-ship:easy-ship@localhost:5432/easy-ship";
const boss = new PgBoss(databaseUrl);

boss.on('error', error => console.error('pg-boss error:', error));

export const QUEUE_NAMES = {
  GENERATE_ORDER: 'generate-order'
}

export const startQueue = async () => {
  try {
    await boss.start();
    console.log('Queue started successfully');

    if (!(await boss.getQueueSize(QUEUE_NAMES.GENERATE_ORDER))) {
      await boss.createQueue(QUEUE_NAMES.GENERATE_ORDER);
    }

    // Register workers
    boss.work(QUEUE_NAMES.GENERATE_ORDER, async (jobs) => {
      const job = jobs[0];
      const { shop, order, topic } = job.data;
      
      try {
        console.log('===========Working on order', job.data);
        
        // Get shop settings
        const settings = await prisma.samedaySettings.findUnique({
          where: { shop }
        });

        if (!settings?.token) {
          console.error(`No Sameday settings found for shop: ${shop}`);
          return;
        }

        // Process order here
        console.log(`Processing order ${order.id} for shop ${shop}`);
        
        // TODO: Implement order processing logic
        // 429 retry

        
      } catch (error) {
        console.error('Error processing order:', error);
        throw error; // This will cause the job to be retried
      }
    });
  } catch (error) {
    console.error('Error starting queue:', error);
    throw error;
  }
}

export { boss };