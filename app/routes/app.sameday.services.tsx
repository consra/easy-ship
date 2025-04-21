import { useState, useCallback } from "react";
import { json, type ActionFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit } from "@remix-run/react";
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
  Select,
  InlineStack,
  Toast
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";

interface Service {
  samedayId: string;
  name: string;
  description: string;
  price: number;
  priceFree: number;
  envMode: string;
  country: string;
  enabled: boolean;
  productId?: string;
}

// Function to convert country code to flag emoji
const getCountryFlag = (countryCode: string) => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

export const loader = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  
  // Fetch services from Sameday API
  // This is a mock - replace with actual API call
  const services = [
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
      samedayId: '24H',
      name: '24H',
      description: 'Next Day Delivery',
      price: 5,
      priceFree: 50,
      envMode: 'test',
      country: 'RO',
      enabled: true
    }
  ];
  
  // Check which services have products already created
  for (const service of services) {
    // Query for products with the service ID in metafields
    const response = await admin.graphql(`
      query {
        products(first: 1, query: "tag:sameday-service-${service.samedayId}") {
          edges {
            node {
              id
            }
          }
        }
      }
    `);
    
    const responseJson = await response.json();
    const products = responseJson.data.products.edges;
    
    if (products.length > 0) {
      service.productId = products[0].node.id;
      service.enabled = true;
    }
  }
  
  return json({ services });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action") as string;
  const serviceId = formData.get("serviceId") as string;
  const serviceName = formData.get("serviceName") as string;
  const serviceDescription = formData.get("serviceDescription") as string;
  const servicePrice = parseFloat(formData.get("servicePrice") as string);
  
  if (action === "activate") {
    // Create a new product for this service
    const response = await admin.graphql(`
      mutation {
        productCreate(input: {
          title: "Sameday ${serviceName}",
          descriptionHtml: "${serviceDescription}",
          productType: "SHIPPING_SERVICE",
          tags: ["sameday-service", "sameday-service-${serviceId}"],
          published: false,
          metafields: [
            {
              namespace: "sameday",
              key: "service_id",
              value: "${serviceId}",
              type: "single_line_text_field"
            },
            {
              namespace: "sameday",
              key: "price",
              value: "${servicePrice}",
              type: "number_decimal"
            }
          ]
        }) {
          product {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
    `);
    
    const responseJson = await response.json();
    const productId = responseJson.data.productCreate.product?.id;
    
    // Store the service and product information in the database
    if (productId) {
      await prisma.samedayService.upsert({
        where: { 
          samedayId_shop: {
            samedayId: serviceId,
            shop: session.shop
          }
        },
        update: {
          name: serviceName,
          description: serviceDescription,
          price: servicePrice,
          productId: productId,
          enabled: true
        },
        create: {
          samedayId: serviceId,
          shop: session.shop,
          name: serviceName,
          description: serviceDescription,
          price: servicePrice,
          productId: productId,
          enabled: true
        }
      });
    }
    
    return json({ 
      success: true, 
      message: `Service ${serviceName} activated successfully`,
      productId: productId
    });
  } 
  else if (action === "deactivate") {
    const productId = formData.get("productId") as string;
    
    // Delete the product
    if (productId) {
      await admin.graphql(`
        mutation {
          productDelete(input: {
            id: "${productId}"
          }) {
            deletedProductId
            userErrors {
              field
              message
            }
          }
        }
      `);
      
      // Update the database record
      await prisma.samedayService.updateMany({
        where: { 
          samedayId: serviceId,
          shop: session.shop
        },
        data: {
          enabled: false,
          productId: null
        }
      });
    }
    
    return json({ 
      success: true, 
      message: `Service ${serviceName} deactivated successfully`
    });
  }
  
  return json({ success: false, message: "Invalid action" });
};

export default function SamedayServices() {
  const { services } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  const handleEdit = (service: Service) => {
    setEditingService({ ...service });
    setShowEditModal(true);
  };

  const handleEditChange = (field: keyof Service, value: any) => {
    if (editingService) {
      setEditingService({ ...editingService, [field]: value });
    }
  };

  const handleSave = () => {
    // Save changes to the service
    setShowEditModal(false);
    setToastMessage("Service updated successfully");
    setShowToast(true);
  };

  const handleActivateService = (service: Service) => {
    const formData = new FormData();
    formData.append("action", "activate");
    formData.append("serviceId", service.samedayId);
    formData.append("serviceName", service.name);
    formData.append("serviceDescription", service.description);
    formData.append("servicePrice", service.price.toString());
    
    submit(formData, { method: "post" });
    setToastMessage(`Activating ${service.name} service...`);
    setShowToast(true);
  };

  const handleDeactivateService = (service: Service) => {
    const formData = new FormData();
    formData.append("action", "deactivate");
    formData.append("serviceId", service.samedayId);
    formData.append("serviceName", service.name);
    if (service.productId) {
      formData.append("productId", service.productId);
    }
    
    submit(formData, { method: "post" });
    setToastMessage(`Deactivating ${service.name} service...`);
    setShowToast(true);
  };

  // Prepare data for the table
  const rows = services.map((service: Service) => [
    <Text variant="bodyMd" fontWeight="bold" as="span">{service.name}</Text>,
    service.samedayId,
    service.description,
    `${service.price} RON`,
    service.priceFree > 0 ? `Free over ${service.priceFree} RON` : 'No free shipping',
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <Badge status={service.enabled ? "success" : "attention"}>
        {service.enabled ? "Active" : "Inactive"}
      </Badge>
      <span style={{ fontSize: '1.2em' }}>{getCountryFlag(service.country)}</span>
    </div>,
    <InlineStack gap="200">
      <Button onClick={() => handleEdit(service)} size="slim">
        Edit
      </Button>
      {service.enabled ? (
        <Button 
          onClick={() => handleDeactivateService(service)} 
          tone="critical"
          size="slim"
        >
          Deactivate
        </Button>
      ) : (
        <Button 
          onClick={() => handleActivateService(service)} 
          tone="success"
          size="slim"
        >
          Activate
        </Button>
      )}
    </InlineStack>
  ]);

  return (
    <Page title="Sameday Services">
      {showToast && (
        <Toast content={toastMessage} onDismiss={() => setShowToast(false)} />
      )}
      
      <Layout>
        <Layout.Section>
          <Card>
            <DataTable
              columnContentTypes={[
                'text',
                'text',
                'text',
                'text',
                'text',
                'text',
                'text'
              ]}
              headings={[
                'Service',
                'ID',
                'Description',
                'Price',
                'Free Shipping',
                'Status',
                'Actions'
              ]}
              rows={rows}
            />
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Service"
        primaryAction={{
          content: 'Save',
          onAction: handleSave,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: () => setShowEditModal(false),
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
