import { useState, useCallback } from "react";
import {
  Page,
  LegacyCard,
  ResourceList,
  ResourceItem,
  Button,
  Text,
  Badge,
  Modal,
  FormLayout,
  TextField,
  Select,
  EmptyState
} from "@shopify/polaris";

interface PickupPoint {
  id: number;
  name: string;
  address: string;
  contactPerson: string;
  phone: string;
  default: boolean;
}

export default function SamedayPickupPoints() {
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([
    {
      id: 1,
      name: 'Main Warehouse',
      address: '123 Main St, City',
      contactPerson: 'John Doe',
      phone: '123-456-7890',
      default: true,
    },
    {
      id: 2,
      name: 'Secondary Location',
      address: '456 Second Ave, City',
      contactPerson: 'Jane Smith',
      phone: '098-765-4321',
      default: false,
    },
  ]);

  const [modalActive, setModalActive] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [isDefault, setIsDefault] = useState('false');

  const handleModalChange = useCallback(() => setModalActive(!modalActive), [modalActive]);
  
  const handleNameChange = useCallback((value: string) => setName(value), []);
  const handleAddressChange = useCallback((value: string) => setAddress(value), []);
  const handleContactPersonChange = useCallback((value: string) => setContactPerson(value), []);
  const handlePhoneChange = useCallback((value: string) => setPhone(value), []);
  const handleDefaultChange = useCallback((value: string) => setIsDefault(value), []);

  const setAsDefault = useCallback((id: number) => {
    setPickupPoints(
      pickupPoints.map((point) => ({
        ...point,
        default: point.id === id,
      }))
    );
  }, [pickupPoints]);

  const handleAddPickupPoint = useCallback(() => {
    const newPoint = {
      id: pickupPoints.length + 1,
      name,
      address,
      contactPerson,
      phone,
      default: isDefault === 'true',
    };
    
    if (newPoint.default) {
      setPickupPoints(
        pickupPoints.map((point) => ({
          ...point,
          default: false,
        }))
      );
    }
    
    setPickupPoints([...pickupPoints, newPoint]);
    setModalActive(false);
    
    // Reset form
    setName('');
    setAddress('');
    setContactPerson('');
    setPhone('');
    setIsDefault('false');
  }, [pickupPoints, name, address, contactPerson, phone, isDefault]);

  return (
    <Page
      title="Sameday Pickup Points"
      primaryAction={
        <Button variant="primary" onClick={handleModalChange}>Add Pickup Point</Button>
      }
    >
      <LegacyCard>
        <ResourceList
          resourceName={{ singular: 'pickup point', plural: 'pickup points' }}
          items={pickupPoints}
          renderItem={(point) => {
            const { id, name, address, contactPerson, phone, default: isDefault } = point;
            const defaultBadge = isDefault ? (
              <Badge tone="success">Default</Badge>
            ) : null;
            return (
              <ResourceItem
                id={id.toString()}
                accessibilityLabel={`View details for ${name}`}
                onClick={() => {}}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text variant="bodyMd" fontWeight="bold" as="h3">
                      {name} {defaultBadge}
                    </Text>
                    <div>Address: {address}</div>
                    <div>Contact: {contactPerson}</div>
                    <div>Phone: {phone}</div>
                  </div>
                  {!isDefault && (
                    <Button 
                      onClick={() => setAsDefault(id)}
                    >
                      Set as Default
                    </Button>
                  )}
                </div>
              </ResourceItem>
            );
          }}
          emptyState={
            <EmptyState
              heading="No pickup points found"
              image=""
            >
              <p>Add pickup points to manage your shipping locations.</p>
            </EmptyState>
          }
        />
      </LegacyCard>

      {/* <Modal
        open={modalActive}
        onClose={handleModalChange}
        title="Add Pickup Point"
        primaryAction={{
          content: 'Add',
          onAction: handleAddPickupPoint,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleModalChange,
          },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Name"
              value={name}
              onChange={handleNameChange}
              autoComplete="off"
              requiredIndicator
            />
            
            <TextField
              label="Address"
              value={address}
              onChange={handleAddressChange}
              autoComplete="off"
              requiredIndicator
            />
            
            <TextField
              label="Contact Person"
              value={contactPerson}
              onChange={handleContactPersonChange}
              autoComplete="off"
              requiredIndicator
            />
            
            <TextField
              label="Phone"
              value={phone}
              onChange={handlePhoneChange}
              autoComplete="off"
              requiredIndicator
            />
            
            <Select
              label="Default"
              options={[
                {label: 'Yes', value: 'true'},
                {label: 'No', value: 'false'},
              ]}
              onChange={handleDefaultChange}
              value={isDefault}
            />
          </FormLayout>
        </Modal.Section>
      </Modal> */}
    </Page>
  );
} 