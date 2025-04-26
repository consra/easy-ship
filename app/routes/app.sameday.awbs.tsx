import { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";

import {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Card,
  EmptySearchResult,
  Filters,
  Page,
  ResourceItem,
  ResourceList,
  Text
} from "@shopify/polaris";
import { prisma } from "app/db.server";
import { authenticate } from "app/shopify.server";
import { useCallback, useState } from "react";

interface Awb {
  id: number;
  awbNumber: string;
  awbCost: number | null;
  parcels: { position: number; awbNumber: string }[];
  pdfLink: string;
  status: string;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  if (!shop) {
    throw new Response("Shop parameter is required", { status: 400 });
  }

  // fetch AWBs from the db
  const awbsFromDb = await prisma.orderAwb.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
  });

  const awbs = awbsFromDb.map((awb) => ({
    id: awb.id,
    awbNumber: awb.awbNumber,
    awbCost: awb.awbCost,
    parcels: awb.parcels,
    pdfLink: awb.awbPdf,
    status: awb.status,
  }));

  return { awbs };
};
export default function SamedayAwbs() {
  const { awbs } = useLoaderData<typeof loader>();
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
    // idk if this works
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
    // idk if this works
    console.log(`Downloading AWB: ${awbNumber}...`);
    const link = document.createElement("a");
    link.href = pdfLink;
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

  const filteredItems = awbs.filter((awb) => {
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
            const { id, awbNumber, awbCost, parcels, pdfLink, status } = awb;
            const statusBadge = getStatusBadge(status);
            return (
              // <ResourceItem
              //   id={id.toString()}
              //   accessibilityLabel={`View details for ${awbNumber}`}
              //   onClick={() => { }}
              // >
              //   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              //     <div>
              //       <Text variant="bodyMd" fontWeight="bold" as="h3">
              //         {awbNumber}
              //       </Text>
              //       <div>Date: {date}</div>
              //       <div>Service: {service}</div>
              //       <div>Recipient: {recipient}</div>
              //       <div style={{ marginTop: '0.5rem' }}>{statusBadge}</div>
              //     </div>
              //     <ButtonGroup>
              //       <Button onClick={() => printAWB(pdfLink, awbNumber)}>
              //         🖨️ Print
              //       </Button>
              //       <Button onClick={() => downloadAWB(pdfLink, awbNumber)}>
              //         📥 Download
              //       </Button>
              //     </ButtonGroup>
              //   </div>
              // </ResourceItem>

              <ResourceItem id={id.toString()} accessibilityLabel={`View details for ${awbNumber}`} onClick={() => { }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <Text variant="bodyMd" fontWeight="bold" as="h3">
                      {awbNumber}
                    </Text>
                    <div>Cost: {awbCost ? `${awbCost} RON` : "N/A"}</div>
                    {/* <div>Parcels: {parcels}</div> */}
                    <div>Status: {status}</div>
                  </div>
                  <ButtonGroup>
                    <Button onClick={() => window.open(pdfLink, "_blank")}>View PDF</Button>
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
            <Box padding="400">
              <EmptySearchResult
                title="No AWBs found"
                description="No AWBs match your search criteria."
                withIllustration
              />
            </Box>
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