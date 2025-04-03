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
  Filters,
  EmptyState
} from "@shopify/polaris";

interface Awb {
  id: number;
  awbNumber: string;
  date: string;
  status: string;
  service: string;
  recipient: string;
}

export default function SamedayAwbs() {
  // Mock data - replace with actual API call
  const [awbs, setAwbs] = useState<Awb[]>([
    {
      id: 1,
      awbNumber: 'AWB12345678',
      date: '2023-05-15',
      status: 'Delivered',
      service: 'Standard Delivery',
      recipient: 'John Doe',
    },
    {
      id: 2,
      awbNumber: 'AWB87654321',
      date: '2023-05-16',
      status: 'In Transit',
      service: 'Express Delivery',
      recipient: 'Jane Smith',
    },
    {
      id: 3,
      awbNumber: 'AWB11223344',
      date: '2023-05-17',
      status: 'Pending',
      service: 'Same Day Delivery',
      recipient: 'Bob Johnson',
    },
  ]);

  const [queryValue, setQueryValue] = useState('');

  const handleQueryValueChange = useCallback(
    (value: string) => setQueryValue(value),
    [],
  );

  const handleQueryValueRemove = useCallback(() => setQueryValue(''), []);
  const handleClearAll = useCallback(() => {
    handleQueryValueRemove();
  }, [handleQueryValueRemove]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered':
        return <Badge status="success">Delivered</Badge>;
      case 'In Transit':
        return <Badge status="info">In Transit</Badge>;
      case 'Pending':
        return <Badge status="warning">Pending</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const printAwb = useCallback((awbNumber: string) => {
    console.log(`Printing AWB: ${awbNumber}`);
    // Implement print functionality
  }, []);

  const downloadAwb = useCallback((awbNumber: string) => {
    console.log(`Downloading AWB: ${awbNumber}`);
    // Implement download functionality
  }, []);

  const filters = [
    {
      key: 'awbNumber',
      label: 'AWB Number',
      filter: (
        <TextField
          label="AWB Number"
          value={queryValue}
          onChange={handleQueryValueChange}
          autoComplete="off"
          labelHidden
        />
      ),
      shortcut: true,
    },
  ];

  const appliedFilters = !isEmpty(queryValue)
    ? [
        {
          key: 'awbNumber',
          label: disambiguateLabel('awbNumber', queryValue),
          onRemove: handleQueryValueRemove,
        },
      ]
    : [];

  const filteredItems = awbs.filter((awb) => {
    return (
      !queryValue ||
      awb.awbNumber.toLowerCase().includes(queryValue.toLowerCase())
    );
  });

  return (
    <Page title="Sameday AWBs">
      <LegacyCard>
        <ResourceList
          resourceName={{ singular: 'AWB', plural: 'AWBs' }}
          items={filteredItems}
          renderItem={(awb) => {
            const { id, awbNumber, date, status, service, recipient } = awb;
            const statusBadge = getStatusBadge(status);
            return (
              <ResourceItem
                id={id.toString()}
                accessibilityLabel={`View details for ${awbNumber}`}
                onClick={() => {}}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Text variant="bodyMd" fontWeight="bold" as="h3">
                      {awbNumber}
                    </Text>
                    <div>Date: {date}</div>
                    <div>Service: {service}</div>
                    <div>Recipient: {recipient}</div>
                    <div style={{ marginTop: '0.5rem' }}>{statusBadge}</div>
                  </div>
                  <ButtonGroup>
                    <Button onClick={() => printAwb(awbNumber)}>
                      🖨️ Print
                    </Button>
                    <Button onClick={() => downloadAwb(awbNumber)}>
                      📥 Download
                    </Button>
                  </ButtonGroup>
                </div>
              </ResourceItem>
            );
          }}
          filterControl={
            <Filters
              queryValue={queryValue}
              filters={filters}
              appliedFilters={appliedFilters}
              onQueryChange={handleQueryValueChange}
              onQueryClear={handleQueryValueRemove}
              onClearAll={handleClearAll}
            >
              <div style={{ paddingLeft: '8px' }}>
                <Button>🔍 Search</Button>
              </div>
            </Filters>
          }
          emptyState={
            <EmptyState
              heading="No AWBs found"
              image=""
            >
              <p>No AWBs match your search criteria.</p>
            </EmptyState>
          }
        />
      </LegacyCard>
    </Page>
  );
}

// Helper functions
function disambiguateLabel(key: string, value: string): string {
  switch (key) {
    case 'awbNumber':
      return `AWB Number: ${value}`;
    default:
      return value;
  }
}

function isEmpty(value: string): boolean {
  return value === '';
}

// Add missing TextField component with emoji instead of icon
function TextField({ 
  label, 
  value, 
  onChange, 
  autoComplete, 
  labelHidden 
}: { 
  label: string; 
  value: string; 
  onChange: (value: string) => void; 
  autoComplete: string; 
  labelHidden?: boolean;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {!labelHidden && <label style={{ marginRight: '8px' }}>{label}</label>}
      <div style={{ position: 'relative', width: '100%' }}>
        <div style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)' }}>
          🔍
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder="Search"
          style={{ 
            width: '100%', 
            padding: '8px 8px 8px 32px',
            border: '1px solid #c4cdd5',
            borderRadius: '3px'
          }}
        />
      </div>
    </div>
  );
} 