import { useState, useEffect } from "react";
import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  LegacyCard,
  Text,
  Badge,
  EmptyState,
  Banner,
  DataTable,
  Layout,
  Button
} from "@shopify/polaris";
import { authenticate } from "app/shopify.server";
import { SamedayClient } from "app/lib/sameday/client";
import { SamedayGetPickupPointsRequest } from "app/lib/sameday/requests/pickup-points";

interface PickupPoint {
  id: number;
  alias: string;
  address: string;
  status: boolean;
  defaultPickupPoint: boolean;
  cutOff: string;
  country: {
    id: number;
    name: string;
    code: string;
  };
  county: {
    id: number;
    name: string;
    code: string;
  };
  city: {
    id: number;
    name: string;
    samedayDeliveryAgency: string;
    samedayPickupAgency: string;
    extraKM: number;
  };
  pickupPointContactPerson: Array<{
    name: string;
    phoneNumber: string;
    email: string;
    defaultContactPerson: boolean;
  }>;
}

// Add LockerPlugin type declaration
declare global {
  interface Window {
    LockerPlugin: {
      init: (config: any) => void;
      getInstance: () => {
        subscribe: (callback: (msg: any) => void) => void;
        open: () => void;
        close: () => void;
      };
    };
  }
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  
  try {
    // Create Sameday client
    const client = new SamedayClient(
      process.env.SAMEDAY_USERNAME || 'test',
      process.env.SAMEDAY_PASSWORD || 'test',
      process.env.SAME_DAY_API_URL || 'https://sameday-api.demo.zitec.com',
      'Shopify App',
      '1.0.0',
      shop
    );
    
    // Create request for pickup points
    const pickupPointsRequest = new SamedayGetPickupPointsRequest();
    
    // Send request directly through client
    const response = await client.getPickupPoints(pickupPointsRequest);
    
    // Transform response to our PickupPoint interface
    const pickupPoints = response.getPickupPoints();
    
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
  const [selectedLocker, setSelectedLocker] = useState<any>(null);

  useEffect(() => {
    // Add the Locker Plugin script
    const script = document.createElement('script');
    script.src = 'https://cdn.sameday.ro/locker-plugin/lockerpluginsdk.js';
    script.async = true;
    document.body.appendChild(script);

    script.onload = () => {
      try {
        // Initialize the Locker Plugin with all required parameters
        window.LockerPlugin.init({
          clientId: '11d773d6-5a44-4c48-8e69-72590241bb4b',
          countryCode: "RO",
          langCode: "en",
          city: "Bucuresti", // Default city
          county: "Bucuresti", // Default county
          theme: "light",
          apiUsername: 'test',
          filters: [
            { showLockers: true },
            { showPudos: true }
          ],
          initialMapCenter: "City"
        });

        const pluginInstance = window.LockerPlugin.getInstance();
        
        // Subscribe to locker selection
        pluginInstance.subscribe((msg) => {
          console.log("Selected locker:", msg);
          setSelectedLocker(msg);
        });
      } catch (error) {
        console.error('Error initializing Locker Plugin:', error);
      }
    };

    script.onerror = (error) => {
      console.error('Error loading Locker Plugin script:', error);
    };

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleOpenLockerMap = () => {
    try {
      const pluginInstance = window.LockerPlugin.getInstance();
      pluginInstance.open();
    } catch (error) {
      console.error('Error opening Locker Map:', error);
    }
  };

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
  const rows = (pickupPoints as PickupPoint[]).map((point: PickupPoint) => [
    <Text variant="bodyMd" fontWeight="bold" as="h3">{point.alias}</Text>,
    point.id,
    `${point.city.name}, ${point.county.name}`,
    point.pickupPointContactPerson[0]?.name || '-',
    point.pickupPointContactPerson[0]?.phoneNumber || '-',
    <div style={{ display: 'flex', gap: '8px' }}>
      {getStatusBadge(point.status ? 'active' : 'inactive')}
      {getDefaultBadge(point.defaultPickupPoint)}
    </div>
  ]);

  return (
    <Page
      title="Sameday Pickup Points"
      primaryAction={{
        content: 'View on Map',
        onAction: handleOpenLockerMap
      }}
    >
      {error && (
        <div style={{ marginBottom: '16px' }}>
          <Banner tone="critical">
            <p>{error}</p>
          </Banner>
        </div>
      )}

      <Layout>
        <Layout.Section>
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
        </Layout.Section>
      </Layout>
    </Page>
  );
}
