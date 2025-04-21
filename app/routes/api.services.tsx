import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { prisma } from "../db.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");
  
  if (!shop) {
    return json({ error: "Shop parameter is required" }, { status: 400 });
  }
  
  try {
    // Verify the request is authenticated
    await authenticate.public.appProxy(request);
    
    // Fetch active services for the shop
    const services = await prisma.samedayService.findMany({
      where: {
        shop,
        enabled: true,
        productId: { not: null }
      },
      select: {
        samedayId: true,
        name: true,
        description: true,
        price: true,
        productId: true
      }
    });
    
    return json({ services });
  } catch (error) {
    console.error("Error fetching services:", error);
    return json({ error: "Unauthorized" }, { status: 401 });
  }
}; 