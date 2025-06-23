import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "app/shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  try {
    const response = await admin.graphql(`
      query {
        locations(first: 50) {
          edges {
            node {
              id
              name
            }
          }
        }
      }
    `);

    const responseJson = await response.json();
    const locations = responseJson.data.locations.edges.map((edge: any) => ({
      id: edge.node.id,
      name: edge.node.name
    }));

    return json({ locations });
  } catch (error) {
    console.error('Error fetching Shopify locations:', error);
    return json({ error: 'Failed to fetch locations' }, { status: 500 });
  }
};
