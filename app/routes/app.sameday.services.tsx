import { useState, useEffect } from "react";
import { json, type ActionFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit, useActionData } from "@remix-run/react";
import {
  Page,
  Button,
  Text,
  Badge,
  DataTable,
  Layout,
  Card,
  Modal,
  FormLayout,
  TextField,
  InlineStack,
  Toast
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";
import { createSamedayClient } from "app/service/client.service";
import { SamedayGetServicesRequest } from "app/lib/sameday/requests/services";

interface Service {
  id: number;
  name: string;
  serviceCode: string;
  deliveryType: {
    id: number;
    name: string;
  };
  defaultServices: boolean;
  serviceOptionalTaxes: any[];
  // Additional fields for UI
  description?: string;
  price?: number;
  priceFree?: number;
  envMode?: string;
  country?: string;
  enabled?: boolean;
  productId?: string;
}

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

export const loader = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;
  let services: Service[] = [];

  try {
    // First check if we have services in the database
    const dbServices = await prisma.samedayService.findMany({
      where: { shop },
      orderBy: { samedayId: 'asc' }
    });
    
    // If we have services in the database, use those
    if (dbServices.length > 0) {
      services = dbServices.map((dbService, index) => ({
        id: parseInt(dbService.samedayId),
        name: dbService.name,
        serviceCode: dbService.code,
        description: dbService.description,
        price: dbService.price,
        priceFree: dbService.priceFree,
        defaultServices: dbService.defaultServices,
        deliveryType: typeof dbService.deliveryType === 'string' ? JSON.parse(dbService.deliveryType) : dbService.deliveryType || { id: 0, name: '' },
        serviceOptionalTaxes: Array.isArray(dbService.serviceOptionalTaxes) ? dbService.serviceOptionalTaxes : [],
        envMode: 'production',
        country: 'RO',
        enabled: dbService.enabled,
        productId: dbService.productId || undefined,
      }));
    } else {
      // If no services in database, fetch from API
      // Create Sameday client
      const client = await createSamedayClient(shop!);
      
      // Create request for services
      const servicesRequest = new SamedayGetServicesRequest();

      console.log('Calling Sameday getServices API for shop', shop);
      
      // Send request directly through client
      const response = await client.getServices(servicesRequest);
      
      // Get the raw services from the API
      const rawServices = response.getServices();
      
      // Transform the raw services to match our Service interface
      services = rawServices.map((rawService: any, index: number) => ({
        ...rawService,
        // Add default values for UI fields
        description: '',
        price: 0,
        priceFree: 0,
        envMode: 'production',
        country: 'RO',
        enabled: false
      }));
      
      // Store the services in the database for future use
      for (const service of services) {
        await prisma.samedayService.create({
          data: {
            samedayId: service.id.toString(),
            shop: shop,
            name: service.name,
            code: service.serviceCode,
            defaultServices: service.defaultServices,
            deliveryType: service.deliveryType,
            serviceOptionalTaxes: service.serviceOptionalTaxes,
            description: service.description || '',
            price: service.price || 0,
            priceFree: service.priceFree || 0,
            enabled: service.enabled || false
          }
        });
      }
    }

  } catch (err: any) {
    console.error('Error fetching services:', err);
  }
    
  return json({ services });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action") as string;
  const serviceCode = formData.get("serviceCode") as string;
  const serviceName = formData.get("serviceName") as string;
  const serviceDescription = formData.get("serviceDescription") as string;
  const servicePrice = parseFloat(formData.get("servicePrice") as string);
  const servicePriceFree = parseFloat(formData.get("servicePriceFree") as string);
  
  if (action === "update") {
    // Get the current service to check if it has a productId
    const currentService = await prisma.samedayService.findUnique({
      where: { 
        code_shop: {
          code: serviceCode,
          shop: session.shop
        }
      }
    });

    // Update the service in the database
    await prisma.samedayService.update({
      where: { 
        code_shop: {
          code: serviceCode,
          shop: session.shop
        }
      },
      data: {
        name: serviceName,
        description: serviceDescription,
        price: servicePrice,
        priceFree: servicePriceFree
      }
    });

    // If the service has a productId, update the corresponding Shopify product
    if (currentService?.productId) {
      try {
        // Update the product in Shopify
        const response = await admin.graphql(`
          mutation {
            productUpdate(input: {
              id: "${currentService.productId}",
              title: "Sameday ${serviceName}",
              descriptionHtml: "${serviceDescription}",
              metafields: [
                {
                  namespace: "sameday",
                  key: "price",
                  value: "${servicePrice}",
                  type: "number_decimal"
                },
                {
                  namespace: "sameday",
                  key: "price_free",
                  value: "${servicePriceFree}",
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
        
        // Check for errors in the response
        if (responseJson.data.productUpdate.userErrors && responseJson.data.productUpdate.userErrors.length > 0) {
          const errors = responseJson.data.productUpdate.userErrors.map((err: any) => `${err.field}: ${err.message}`).join(', ');
          console.error('Error updating Shopify product:', errors);
          // Continue with success message for service update, but log the product update error
        }
      } catch (error: any) {
        console.error('Error updating Shopify product:', error);
        // Continue with success message for service update, but log the product update error
      }
    }

    return json({ 
      success: true, 
      message: `Service ${serviceName} updated successfully`
    });
  }
  else if (action === "activate") {
    try {
      // Create a new product for this service
      const response = await admin.graphql(`
        mutation {
          productCreate(input: {
            title: "Sameday ${serviceName}",
            descriptionHtml: "${serviceDescription}",
            productType: "SHIPPING_SERVICE",
            tags: ["sameday-service", "sameday-service-${serviceCode}"],
            published: false,
            metafields: [
              {
                namespace: "sameday",
                key: "service_code",
                value: "${serviceCode}",
                type: "single_line_text_field"
              },
              {
                namespace: "sameday",
                key: "price",
                value: "${servicePrice}",
                type: "number_decimal"
              },
              {
                namespace: "sameday",
                key: "price_free",
                value: "${servicePriceFree}",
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
      
      // Check for errors in the response
      if (responseJson.data.productCreate.userErrors && responseJson.data.productCreate.userErrors.length > 0) {
        const errors = responseJson.data.productCreate.userErrors.map((err: any) => `${err.field}: ${err.message}`).join(', ');
        return json({ 
          success: false, 
          message: `Failed to activate service: ${errors}`
        });
      }
      
      const productId = responseJson.data.productCreate.product?.id;
      
      // Store the service and product information in the database
      if (productId) {
        await prisma.samedayService.update({
          where: { 
            code_shop: {
              code: serviceCode,
              shop: session.shop
            }
          },
          data: {
            productId: productId,
            enabled: true
          }
        });
        
        return json({ 
          success: true, 
          message: `Service ${serviceName} activated successfully`,
          productId: productId
        });
      } else {
        return json({ 
          success: false, 
          message: `Failed to activate service: No product ID returned`
        });
      }
    } catch (error: any) {
      console.error('Error activating service:', error);
      return json({ 
        success: false, 
        message: `Error activating service: ${error.message || 'Unknown error'}`
      });
    }
  } 
  else if (action === "deactivate") {
    try {
      const productId = formData.get("productId") as string;
      
      // Delete the product
      if (productId) {
        const response = await admin.graphql(`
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
        
        const responseJson = await response.json();
        
        // Check for errors in the response
        if (responseJson.data.productDelete.userErrors && responseJson.data.productDelete.userErrors.length > 0) {
          const errors = responseJson.data.productDelete.userErrors.map((err: any) => `${err.field}: ${err.message}`).join(', ');
          return json({ 
            success: false, 
            message: `Failed to deactivate service: ${errors}`
          });
        }
        
        // Update the database record
        await prisma.samedayService.update({
          where: { 
            code_shop: {
              code: serviceCode,
              shop: session.shop
            }
          },
          data: {
            enabled: false,
            productId: null
          }
        });
        
        return json({ 
          success: true, 
          message: `Service ${serviceName} deactivated successfully`
        });
      } else {
        return json({ 
          success: false, 
          message: `Failed to deactivate service: No product ID provided`
        });
      }
    } catch (error: any) {
      console.error('Error deactivating service:', error);
      return json({ 
        success: false, 
        message: `Error deactivating service: ${error.message || 'Unknown error'}`
      });
    }
  }
  
  return json({ success: false, message: "Invalid action" });
};

export default function SamedayServices() {
  const { services } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [toastError, setToastError] = useState(false);

  // Handle action response
  useEffect(() => {
    if (actionData) {
      setToastMessage(actionData.message);
      setToastError(!actionData.success);
      setShowToast(true);
    }
  }, [actionData]);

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
    if (!editingService) return;

    const formData = new FormData();
    formData.append("action", "update");
    formData.append("serviceCode", editingService.serviceCode);
    formData.append("serviceName", editingService.name);
    formData.append("serviceDescription", editingService.description || '');
    formData.append("servicePrice", editingService.price?.toString() || '0');
    formData.append("servicePriceFree", editingService.priceFree?.toString() || '0');

    submit(formData, { method: "post" });
    setShowEditModal(false);
    setToastMessage("Service updated successfully");
    setToastError(false);
    setShowToast(true);
  };

  const handleActivateService = (service: Service) => {
    const formData = new FormData();
    formData.append("action", "activate");
    formData.append("serviceCode", service.serviceCode);
    formData.append("serviceName", service.name);
    formData.append("serviceDescription", service.description || '');
    formData.append("servicePrice", service.price?.toString() || '0');
    formData.append("servicePriceFree", service.priceFree?.toString() || '0');
    
    submit(formData, { method: "post" });
    setToastMessage(`Activating ${service.name} service...`);
    setToastError(false);
    setShowToast(true);
  };

  const handleDeactivateService = (service: Service) => {
    const formData = new FormData();
    formData.append("action", "deactivate");
    formData.append("serviceCode", service.serviceCode);
    formData.append("serviceName", service.name);
    if (service.productId) {
      formData.append("productId", service.productId);
    }
    
    submit(formData, { method: "post" });
    setToastMessage(`Deactivating ${service.name} service...`);
    setToastError(false);
    setShowToast(true);
  };

  // Prepare data for the table
  const rows = services.map((service: Service) => [
    <Text variant="bodyMd" fontWeight="bold" as="span">{service.name}</Text>,
    service.serviceCode,
    `${service.price || 0} RON`,
    service.priceFree && service.priceFree > 0 ? `Free over ${service.priceFree} RON` : 'No free shipping',
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <div style={{ width: '80px', textAlign: 'center' }}>
        <Badge tone={service.enabled ? "success" : "warning"}>
          {service.enabled ? "Active" : "Inactive"}
        </Badge>
      </div>
    </div>,
    <span style={{ fontSize: '1.2em' }}>{getCountryFlag(service.country || 'RO')}</span>,
    <InlineStack gap="200">
      <Button onClick={() => handleEdit(service)} size="slim">
        Edit
      </Button>
      <div style={{ width: '100px' }}>
        {service.enabled ? (
          <Button 
            onClick={() => handleDeactivateService(service)} 
            tone="critical"
            size="slim"
            fullWidth
          >
            Deactivate
          </Button>
        ) : (
          <Button 
            onClick={() => handleActivateService(service)} 
            tone="success"
            size="slim"
            fullWidth
          >
            Activate
          </Button>
        )}
      </div>
    </InlineStack>
  ]);

  return (
    <Page title="Sameday Services">
      {showToast && (
        <Toast 
          content={toastMessage} 
          onDismiss={() => setShowToast(false)} 
          error={toastError}
        />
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
                'Name',
                'Code',
                'Price',
                'Free Shipping',
                'Status',
                'Country',
                'Actions'
              ]}
              rows={rows}
              verticalAlign='middle'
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
                helpText="The description that best explains this shipping method to your customers"
                autoComplete="off"
              />
              <TextField
                label="Price"
                type="number"
                value={editingService.price?.toString() || ''}
                onChange={(value) => handleEditChange('price', parseFloat(value))}
                prefix="RON"
                autoComplete="off"
              />
              <TextField
                label="Price Free"
                type="number"
                value={editingService.priceFree?.toString() || ''}
                onChange={(value) => handleEditChange('priceFree', parseFloat(value))}
                prefix="RON"
                helpText="Complete with 0 if you don't want to give free delivery to your customers"
                autoComplete="off"
              />
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f4f6f8', borderRadius: '4px' }}>
                <div>
                  <Text as="p" variant="bodyMd"><strong>Sameday ID:</strong> {editingService.serviceCode}</Text>
                  <Text as="p" variant="bodyMd"><strong>Environment:</strong> {editingService.envMode}</Text>
                  <Text as="p" variant="bodyMd"><strong>Country:</strong> {editingService.country} <span style={{ fontSize: '1.2em' }}>{getCountryFlag(editingService.country || 'RO')}</span></Text>
                  <Text as="p" variant="bodyMd"><strong>Status:</strong> <Badge tone={editingService.enabled ? "success" : "warning"}>{editingService.enabled ? "Active" : "Inactive"}</Badge></Text>
                </div>
              </div>
            </FormLayout>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
}
