import { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
// import emptyStateImage from "@shopify/polaris/images/empty-state.svg";

import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  EmptyState,
  Filters,
  Page,
  ResourceItem,
  ResourceList,
  Text
} from "@shopify/polaris";
import { SamedayClient } from "app/lib/sameday/client";
import { SamedayGetAwbsRequest } from "app/lib/sameday/requests/awbs";
import { useCallback, useState } from "react";

interface Awb {
  id: number;
  awbNumber: string;
  date: string;
  status: string;
  service: string;
  recipient: string;
  delivered: boolean;
  canceled: boolean;
  trackingUrl?: string;
  pdfLink?: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  try {
    // Create Sameday client
    const client = new SamedayClient(
      process.env.SAMEDAY_USERNAME || "test",
      process.env.SAMEDAY_PASSWORD || "test",
      process.env.SAME_DAY_API_URL || "http://localhost:5001",
      "Shopify App",
      "1.0.0"
    );

    const awbsRequest = new SamedayGetAwbsRequest();
    const response = await client.getAWBs(awbsRequest);

    const awbs = response.getAwbs().map((awb: any): Awb => ({
      id: awb.id,
      awbNumber: awb.awbNumber,
      date: awb.date,
      status: awb.status,
      service: awb.service,
      recipient: awb.recipient,
      delivered: awb.delivered ?? false,
      canceled: awb.canceled ?? false,
      trackingUrl: `https://sameday.ro/#awb=${awb.awbNumber}`,
      pdfLink: awb.pdfLink,
    }));

    return Response.json({ awbs, error: null });
  } catch (err: any) {
    console.error("Error fetching AWBs:", err);
    const errorMessage =
      err instanceof Error ? err.message : "An error occurred while fetching AWBs";

    return Response.json({ awbs: [], error: errorMessage });
  }
};

export default function SamedayAwbs() {
  const { awbs, error } = useLoaderData<typeof loader>();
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
        return <Badge tone="success">Delivered</Badge>;
      case 'In Transit':
        return <Badge tone="info">In Transit</Badge>;
      case 'Pending':
        return <Badge tone="warning">Pending</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const printAWB = useCallback((pdfLink: string, awbNumber: string) => {
    console.log(`Printing AWB: ${awbNumber}`);
    const printWindow = window.open(pdfLink);
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
      };
    } else {
      console.error("Could not open print window");
    }
  }, []);

  const downloadAWB = useCallback((pdfLink: string, awbNumber: string) => {
    console.log(`Downloading AWB: ${awbNumber}...`);
    const link = document.createElement("a");
    link.href = 'https:\/\/sameday-api.demo.zitec.com\/api\/awb\/download\/1SDYLR1120277'// pdfLink;
    link.download = `${awbNumber}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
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

  const filteredItems = awbs.filter((awb: Awb) => {
    return (
      !queryValue ||
      awb.awbNumber.toLowerCase().includes(queryValue.toLowerCase())
    );
  });

  return (
    <Page title="Sameday AWBs">
      <Card>
        <ResourceList
          resourceName={{ singular: 'AWB', plural: 'AWBs' }}
          items={filteredItems}
          renderItem={(awb) => {
            const { id, awbNumber, date, status, service, recipient, pdfLink } = awb;
            const statusBadge = getStatusBadge(status);
            return (
              <ResourceItem
                id={id.toString()}
                accessibilityLabel={`View details for ${awbNumber}`}
                onClick={() => { }}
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
                    <Button onClick={() => printAWB(pdfLink, awbNumber)}>
                      🖨️ Print
                    </Button>
                    <Button onClick={() => downloadAWB(pdfLink, awbNumber)}>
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
              image={"https://cdn.shopify.com/s/files/1/0004/1234/5678/files/empty-state.svg?v=1234567890"}

            >
              <p>No AWBs match your search criteria.</p>
            </EmptyState>
          }
        />
      </Card>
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