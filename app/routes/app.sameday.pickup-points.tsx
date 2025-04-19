import { useState } from "react";
import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  LegacyCard,
  Text,
  Badge,
  EmptyState,
  Banner,
  DataTable
} from "@shopify/polaris";
import { authenticate } from "app/shopify.server";
import { SamedayClient } from "app/lib/sameday/client";
import { SamedayGetPickupPointsRequest } from "app/lib/sameday/requests/pickup-points";

interface PickupPoint {
  id: number;
  samedayId: number;
  name: string;
  city: string;
  county: string;
  country: string;
  address: string;
  contactPerson: string;
  phone: string;
  email: string;
  status: string;
  default: boolean;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  
  try {
    // Create Sameday client
    const client = new SamedayClient(
      process.env.SAMEDAY_USERNAME || 'test',
      process.env.SAMEDAY_PASSWORD || 'test',
      process.env.SAME_DAY_API_URL || 'http://localhost:5001',
      'Shopify App',
      '1.0.0',
      shop
    );
    
    // Create request for pickup points
    const pickupPointsRequest = new SamedayGetPickupPointsRequest();
    
    // Send request directly through client
    const response = await client.getPickupPoints(pickupPointsRequest);
    
    // Transform response to our PickupPoint interface
    const pickupPoints = response.getPickupPoints().map((point: any): PickupPoint => ({
      id: point.id,
      samedayId: point.samedayId,
      name: point.name,
      city: point.city,
      county: point.county,
      country: point.country,
      address: point.address,
      contactPerson: point.contactPerson,
      phone: point.phone,
      email: point.email,
      status: point.status,
      default: point.default
    }));
    
    return json({ 
      pickupPoints,
      error: null
    });
  } catch (err: any) {
    console.error('Error fetching pickup points:', err);
    const errorMessage = err instanceof Error ? err.message : 'An error occurred while fetching pickup points';
    
    return json({ 
      pickupPoints: [],
      error: errorMessage
    });
  }
};

export default function SamedayPickupPoints() {
  const { pickupPoints, error } = useLoaderData<typeof loader>();

  const getStatusBadge = (status: string): JSX.Element => {
    return status === 'active' ? (
      <Badge tone="success">Active</Badge>
    ) : (
      <Badge tone="critical">Inactive</Badge>
    );
  };

  const getDefaultBadge = (isDefault: boolean): JSX.Element | null => {
    return isDefault ? (
      <Badge tone="success">Default</Badge>
    ) : null;
  };

  // Prepare data for the table
  const rows = pickupPoints.map((point: PickupPoint) => [
    <Text variant="bodyMd" fontWeight="bold" as="h3">{point.name}</Text>,
    point.samedayId,
    `${point.city}, ${point.county}`,
    point.contactPerson,
    point.phone,
    <div style={{ display: 'flex', gap: '8px' }}>
      {getStatusBadge(point.status)}
      {getDefaultBadge(point.default)}
    </div>
  ]);

  return (
    <Page title="Sameday Pickup Points">
      {error && (
        <div style={{ marginBottom: '16px' }}>
          <Banner status="critical">
            <p>{error}</p>
          </Banner>
        </div>
      )}

      <LegacyCard>
        {pickupPoints.length === 0 ? (
          <EmptyState
            heading="No pickup points found"
            image=""
          >
            <p>No pickup points available.</p>
          </EmptyState>
        ) : (
          <DataTable
            columnContentTypes={[
              'text',
              'numeric',
              'text',
              'text',
              'text',
              'text'
            ]}
            headings={[
              'Name',
              'Sameday ID',
              'Location',
              'Contact Person',
              'Phone',
              'Status'
            ]}
            rows={rows}
            footerContent={`Showing ${pickupPoints.length} pickup points`}
          />
        )}
      </LegacyCard>
    </Page>
  );
} 