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
  Button,
  Select,
  Modal
} from "@shopify/polaris";
import { authenticate } from "app/shopify.server";
import { createSamedayClient } from "app/service/client.service";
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
  shopifyLocationId?: string;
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
    const client = await createSamedayClient(shop!);
    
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
  const [editingPoint, setEditingPoint] = useState<PickupPoint | null>(null);
  const [shopifyLocations, setShopifyLocations] = useState<Array<{id: string, name: string}>>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>('');

  useEffect(() => {
    // Fetch Shopify locations
    const fetchLocations = async () => {
      try {
        const response = await fetch('/api/shopify/locations');
        const data = await response.json();
        setShopifyLocations(data.locations || []);
      } catch (error) {
        console.error('Error fetching Shopify locations:', error);
      }
    };

    fetchLocations();
  }, []);

  const handleEditClick = (point: PickupPoint) => {
    setEditingPoint(point);
    setSelectedLocation(point.shopifyLocationId || '');
  };

  const handleLocationChange = (value: string) => {
    setSelectedLocation(value);
  };

  const handleSaveLocation = async () => {
    if (!editingPoint || !selectedLocation) return;

    try {
      const response = await fetch('/api/shopify/update-location', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pickupPointId: editingPoint.id,
          shopifyLocationId: selectedLocation,
        }),
      });

      if (response.ok) {
        // Refresh the page to show updated data
        window.location.reload();
      }
    } catch (error) {
      console.error('Error updating location:', error);
    }

    setEditingPoint(null);
    setSelectedLocation('');
  };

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
          clientId: 'b8cb2ee3-41b9-4c3d-aafe-1527b453d65e',
          countryCode: "RO",
          langCode: "en",
          city: "Bucuresti", // Default city
          county: "Bucuresti", // Default county
          theme: "light",
          apiUsername: '',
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

  // Function to convert country code to flag emoji
  const getCountryFlag = (countryCode: string) => {
    console.log('countryCode', countryCode);

    if (!countryCode) return '';
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map(char => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  };

  // Prepare data for the table
  const rows = (pickupPoints as PickupPoint[]).map((point: PickupPoint) => [
    <div style={{ maxWidth: '50px' }}>
      {point.id}
    </div>,
    <div style={{ maxWidth: '200px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
      <Text variant="bodyMd" fontWeight="bold" as="p">{point.alias}</Text>
    </div>,
    <div style={{ maxWidth: '200px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
      <Text as="p">{`${point.city.name}, ${point.county.name}`}</Text>
    </div>,
    <span style={{ fontSize: '1.2em' }}>{getCountryFlag(point.country.code)}</span>,
    <div style={{ maxWidth: '300px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
      <Text as="p">{point.address}</Text>
    </div>,
    <div style={{ maxWidth: '300px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
      <Text as="p">{point.pickupPointContactPerson[0]?.name || '-'}</Text>
    </div>,
    <div style={{ maxWidth: '300px', wordBreak: 'break-word', whiteSpace: 'pre-line' }}>
      <Text as="p">{`${point.alias} (${point.address})`}</Text>
    </div>,
    <div style={{ display: 'flex', gap: '4px' }}>
      {getStatusBadge(point.status ? 'active' : 'inactive')}
      {getDefaultBadge(point.defaultPickupPoint)}
    </div>,
    <Button onClick={() => handleEditClick(point)}>Edit</Button>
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
          <div style={{ width: '100%' }}>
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
                    'numeric',
                    'text',
                    'text',
                    'text',
                    'text',
                    'text',
                    'text',
                    'text',
                    'text'
                  ]}
                  headings={[
                    'Sameday ID',
                    'Name', 
                    'Location',
                    'Country',
                    'Address',
                    'Contact Person',
                    'Shopify Location',
                    'Status',
                    'Actions'
                  ]}
                  rows={rows}
                  footerContent={`Showing ${pickupPoints.length} pickup points`}
                />
              )}
            </LegacyCard>
          </div>
        </Layout.Section>
      </Layout>

      <Modal
        open={!!editingPoint}
        onClose={() => setEditingPoint(null)}
        title="Edit Shopify Location"
        primaryAction={{
          content: 'Save',
          onAction: handleSaveLocation,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: () => setEditingPoint(null),
          },
        ]}
      >
        <Modal.Section>
          <Select
            label="Select Shopify Location"
            options={shopifyLocations.map(loc => ({
              label: loc.name,
              value: loc.id
            }))}
            onChange={handleLocationChange}
            value={selectedLocation}
          />
        </Modal.Section>
      </Modal>
    </Page>
  );
}
