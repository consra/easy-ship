import { useState, useCallback } from "react";
import {
  Page,
  Button,
  Text,
  Badge,
  DataTable,
  Layout,
  Card,
  Banner,
  Modal,
  FormLayout,
  TextField,
  Select
} from "@shopify/polaris";

interface Service {
  samedayId: string;
  name: string;
  description: string;
  price: number;
  priceFree: number;
  envMode: string;
  country: string;
  enabled: boolean;
}

// Function to convert country code to flag emoji
const getCountryFlag = (countryCode: string) => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

export default function SamedayServices() {
  // Mock data - replace with actual API call
  const [services, setServices] = useState<Service[]>([
    {
      samedayId: '2H',
      name: '2H',
      description: '2 Hour Delivery',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    },
    {
      samedayId: '3H',
      name: '3H',
      description: '3 Hour Delivery',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    },
    {
      samedayId: '6H',
      name: '6H',
      description: '6 Hour Delivery',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    },
    {
      samedayId: '24H',
      name: '24H',
      description: 'Door to Door Delivery',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    },
    {
      samedayId: 'Locker',
      name: 'Locker Sameday',
      description: 'EasyBox Delivery',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    },
    {
      samedayId: 'Locker Retur',
      name: 'Locker Retur',
      description: 'EasyBox Retur',
      price: 10,
      priceFree: 0,
      envMode: 'test',
      country: 'RO',
      enabled: false
    }
  ]);

  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const refreshServices = useCallback(() => {
    // Implement API call to refresh services
    console.log('Refreshing services...');
  }, []);

  const handleEditClick = useCallback((service: Service) => {
    setEditingService({ ...service });
    setIsEditModalOpen(true);
  }, []);

  const handleEditSubmit = useCallback(() => {
    if (!editingService) return;
    
    setServices(services.map(service => 
      service.samedayId === editingService.samedayId ? editingService : service
    ));
    setIsEditModalOpen(false);
    setEditingService(null);
  }, [editingService, services]);

  const handleEditCancel = useCallback(() => {
    setIsEditModalOpen(false);
    setEditingService(null);
  }, []);

  const handleEditChange = useCallback((field: keyof Service, value: string | number | boolean) => {
    if (!editingService) return;
    setEditingService({
      ...editingService,
      [field]: value
    });
  }, [editingService]);

  const getStatusBadge = (enabled: boolean) => {
    return enabled ? (
      <Badge tone="success" size="large">Active</Badge>
    ) : (
      <Badge tone="critical" size="large">Inactive</Badge>
    );
  };

  const getEnvironmentBadge = (envMode: string) => {
    const isProduction = envMode.toLowerCase() === 'production';
    return (
      <Badge tone={isProduction ? "success" : "warning"} size="large">
        {envMode}
      </Badge>
    );
  };

  return (
    <Page
      title="Sameday Services"
      primaryAction={
        <Button onClick={refreshServices}>Refresh Services</Button>
      }
      subtitle="Manage your delivery service options"
    >
      <Layout>
        <Layout.Section>
          <Banner>
            <p>Configure and manage your delivery services. Toggle services on or off as needed.</p>
          </Banner>
        </Layout.Section>
        
        <Layout.Section>
          <Card>
            <DataTable
              columnContentTypes={[
                'text',
                'text',
                'numeric',
                'numeric',
                'text',
                'text',
                'text',
                'text'
              ]}
              headings={[
                'Sameday ID',
                'Name',
                'Price',
                'Price Free',
                'Environment',
                'Country',
                'Status',
                'Actions'
              ]}
              rows={
                services.map((service) => [
                  <Text as="span" variant="bodyMd" fontWeight="bold">{service.samedayId}</Text>,
                  service.name,
                  <Text as="span" variant="bodyMd" fontWeight="bold">{service.price.toFixed(2)}</Text>,
                  <Text as="span" variant="bodyMd" fontWeight="bold">{service.priceFree.toFixed(2)}</Text>,
                  getEnvironmentBadge(service.envMode),
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '1.2em' }}>{getCountryFlag(service.country)}</span>
                    <Text as="span" variant="bodyMd">{service.country}</Text>
                  </div>,
                  getStatusBadge(service.enabled),
                  <Button onClick={() => handleEditClick(service)}>Edit</Button>
                ])
              }
            />
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={isEditModalOpen}
        onClose={handleEditCancel}
        title="Edit Service"
        primaryAction={{
          content: 'Save',
          onAction: handleEditSubmit,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleEditCancel,
          },
        ]}
      >
        <Modal.Section>
          {editingService && (
            <FormLayout>
              <TextField
                label="Name"
                value={editingService.name}
                onChange={(value) => handleEditChange('name', value)}
                autoComplete="off"
              />
              <TextField
                label="Description"
                value={editingService.description}
                onChange={(value) => handleEditChange('description', value)}
                helpText="The description visible on the checkout page for this shipping method"
                autoComplete="off"
              />
              <TextField
                label="Price"
                type="number"
                value={editingService.price.toString()}
                onChange={(value) => handleEditChange('price', parseFloat(value))}
                prefix="RON"
                autoComplete="off"
              />
              <TextField
                label="Price Free"
                type="number"
                value={editingService.priceFree.toString()}
                onChange={(value) => handleEditChange('priceFree', parseFloat(value))}
                prefix="RON"
                helpText="Complete with 0 if you don't want to give free delivery to your customers"
                autoComplete="off"
              />
              <Select
                label="Status"
                options={[
                  { label: 'Active', value: 'true' },
                  { label: 'Inactive', value: 'false' },
                ]}
                value={editingService.enabled.toString()}
                onChange={(value) => handleEditChange('enabled', value === 'true')}
              />
              
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f4f6f8', borderRadius: '4px' }}>
                <div>
                  <Text as="p" variant="bodyMd"><strong>Sameday ID:</strong> {editingService.samedayId}</Text>
                  <Text as="p" variant="bodyMd"><strong>Environment:</strong> {editingService.envMode}</Text>
                  <Text as="p" variant="bodyMd"><strong>Country:</strong> {editingService.country} <span style={{ fontSize: '1.2em' }}>{getCountryFlag(editingService.country)}</span></Text>
                </div>
              </div>
            </FormLayout>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
}
