import { useState, useCallback } from "react";
import {
  Page,
  LegacyCard,
  ResourceList,
  ResourceItem,
  Button,
  Text,
  Badge,
  ButtonGroup,
  EmptyState
} from "@shopify/polaris";

interface Service {
  id: number;
  name: string;
  code: string;
  active: boolean;
}

export default function SamedayServices() {
  // Mock data - replace with actual API call
  const [services, setServices] = useState<Service[]>([
    {
      id: 1,
      name: 'Standard Delivery',
      code: 'STD',
      active: true,
    },
    {
      id: 2,
      name: 'Express Delivery',
      code: 'EXP',
      active: true,
    },
    {
      id: 3,
      name: 'Same Day Delivery',
      code: 'SDD',
      active: false,
    },
  ]);

  const toggleService = useCallback((id: number) => {
    setServices(
      services.map((service) =>
        service.id === id ? { ...service, active: !service.active } : service
      )
    );
  }, [services]);

  const refreshServices = useCallback(() => {
    // Implement API call to refresh services
    console.log('Refreshing services...');
  }, []);

  return (
    <Page
      title="Sameday Services"
      primaryAction={
        <Button primary onClick={refreshServices}>Refresh Services</Button>
      }
    >
      <LegacyCard>
        <ResourceList
          resourceName={{ singular: 'service', plural: 'services' }}
          items={services}
          renderItem={(service) => {
            const { id, name, code, active } = service;
            const statusBadge = active ? (
              <Badge status="success">Active</Badge>
            ) : (
              <Badge status="critical">Inactive</Badge>
            );

            return (
              <ResourceItem
                id={id.toString()}
                accessibilityLabel={`View details for ${name}`}
                onClick={() => {}}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text variant="bodyMd" fontWeight="bold" as="h3">
                      {name}
                    </Text>
                    <div>Code: {code}</div>
                    <div style={{ marginTop: '0.5rem' }}>{statusBadge}</div>
                  </div>
                  <ButtonGroup>
                    <Button 
                      onClick={() => toggleService(id)}
                    >
                      {active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </ButtonGroup>
                </div>
              </ResourceItem>
            );
          }}
          emptyState={
            <EmptyState
              heading="No services found"
              image=""
            >
              <p>No services are available. Try refreshing the services.</p>
            </EmptyState>
          }
        />
      </LegacyCard>
    </Page>
  );
} 