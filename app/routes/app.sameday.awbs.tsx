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
  Frame,
  Modal,
  Page,
  ResourceItem,
  ResourceList,
  Text
} from "@shopify/polaris";
import { AWBForm } from "app/components/AWBForm";
import { prisma } from "app/db.server";
import { SamedayPostAwbRequest } from "app/lib/sameday/requests/post-awb";
import { authenticate } from "app/shopify.server";
import { useCallback, useRef, useState } from "react";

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
  const [active, setActive] = useState(true);
  const handleToggle = useCallback(() => setActive(!active), [active]);
  const [formData, setFormData] = useState<any>(null);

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

  const generateAWB = async (formData: any) => {
    console.log("Generating AWB with data:", formData);
      // try {
      //   const awbRequest = new SamedayPostAwbRequest(
      //     101, // pickupPointId - TODO; get from.... cart?! after it's been selected
      //     111, // contactPersonId - ?!? TODO; get from somewhere I guess
      //     formData.packageType,
      //     1, // Package number TODO TO REMOVE PACKAGE NUMBER
      //     1, // Service ID - TODO WHERE FROM
      //     "CLIENT", // AWB payment type
      //     {
      //       city: payload.shipping_address.city,
      //       county: payload.shipping_address.province,
      //       address: payload.shipping_address.address1,
      //       name: payload.shipping_address.name,
      //       phone: payload.shipping_address.phone,
      //       email: payload.email,
      //       postalCode: payload.shipping_address.zip,
      //     },
      //     [
      //       {
      //         weight: 1, // Default weight
      //         description: "Order package",
      //       },
      //     ],
      //     100, // Insured value
      //     50, // Cash on delivery amount
      //     "CLIENT", // COD collector type
      //     undefined, // Third-party pickup (optional)
      //     [11, 12], // Service tax IDs (example)
      //     1000, // Delivery interval service type (example)
      //     "Order123", // Reference
      //     "Handle with care", // Observation
      //     "Price observation", // Price observation
      //     "Client observation", // Client observation
      //     undefined, // Locker first mile
      //     undefined, // Locker last mile
      //     undefined, // OOH first mile
      //     undefined, // OOH last mile
      //     "RON" // Currency
      //   );

      //   const client = new SamedayClient(
      //     process.env.SAMEDAY_USERNAME || "test",
      //     process.env.SAMEDAY_PASSWORD || "test",
      //     process.env.SAME_DAY_API_URL || "http://localhost:5001",
      //     "Shopify App",
      //     "1.0.0",
      //     shop
      //   );

      //   // send the request to create the AWB
      //   const response = await client.postAwb(awbRequest);

      //   console.log("AWB Response:", response);

      //   // save AWB data to the database ?
      //   console.log("Attempting to save AWB to database...", response);
      //   await prisma.orderAwb.create({
      //     data: {
      //       shop,
      //       orderId: payload.id,
      //       awbNumber: response.getAwbNumber(),
      //       awbCost: response.getCost(),
      //       parcels: response.getParcels(),
      //       awbPdf: response.getPdfLink(),
      //       status: "Created",
      //     },
      //   });
      //   console.log("AWB successfully saved to database.");
      // } catch (error) {
      //   console.error("Error creating AWB:", error);
      // }
  };

  const handleAWBFormSubmit = () => {
    if (awbFormRef.current) {
      const formData = awbFormRef.current.getFormData();
      console.log("Form Data Submitted:", formData);
      generateAWB(formData);
      setActive(false);
    }
  };
  const awbFormRef = useRef<any>(null); 

  return (
    <Page title="Sameday AWBs">
      <Button onClick={handleToggle}> Create AWB </Button>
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

      <div style={{ height: '500px' }}>
        <Frame>
          <Modal
            open={active}
            onClose={handleToggle}
            title="Create AWB"
            primaryAction={{
              content: 'Create AWB',
              onAction: handleAWBFormSubmit,
            }}
          >
            <Modal.Section>
              <p>
                Use this form to create the AWB for Order XXXXX. Please fill in all required fields.
              </p>
              <AWBForm ref={awbFormRef} />
            </Modal.Section>
          </Modal>
        </Frame>
      </div>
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