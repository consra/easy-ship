import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useFetcher } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  InlineStack,
  Box,
  Banner,
  Divider,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Badge,
} from "@shopify/polaris";
import { useState } from "react";
import { authenticate } from "../shopify.server";
import { prisma } from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  
  // Get settings to check connection status
  const settings = await prisma.samedaySettings.findUnique({
    where: { shop: session.shop }
  });
  
  // Fetch all themes
  const response = await admin.graphql(
    `#graphql
      query getThemes {
        themes(first: 5) {
          nodes {
            id
            name
            role
          }
        }
      }
    `
  );
  
  const responseJson = await response.json();
  const themes = responseJson.data.themes.nodes;
  
  // Fetch Shopify Functions
  const functionsResponse = await admin.graphql(
    `#graphql
      query {
        shopifyFunctions(first: 30) {
          edges {
            node {
              id
              title
            }
          }
        }
      }
    `
  );
  
  const functionsJson = await functionsResponse.json();
  const hideShippingFunction = functionsJson.data.shopifyFunctions.edges
    .find((edge: any) => edge?.node?.title === "hide-shipping-methods")?.node;

  // Fetch delivery customizations to check if function is enabled
  const customizationsResponse = await admin.graphql(
    `#graphql
      query {
        deliveryCustomizations(first: 10) {
          edges {
            node {
              id
              title
              functionId
              enabled
            }
          }
        }
      }
    `
  );
  
  const customizationsJson = await customizationsResponse.json();
  
  // Find customization for our function
  let functionEnabled = false;
  let customizationId = null;
  
  if (hideShippingFunction?.id) {
    const customization = customizationsJson.data.deliveryCustomizations.edges
      .find((edge: any) => edge?.node?.functionId === hideShippingFunction.id)?.node;
    
    if (customization) {
      functionEnabled = customization.enabled;
      customizationId = customization.id;
    }
  }

  return json({
    shop: session.shop,
    cartPickerId: process.env.SHOPIFY_CART_PICKER_ID,
    isConnected: !!settings?.token,
    themes,
    hideShippingFunctionId: hideShippingFunction?.id,
    functionEnabled,
    customizationId
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const functionId = formData.get("functionId") as string;
  const customizationId = formData.get("customizationId") as string;
  const currentlyEnabled = formData.get("currentlyEnabled") === "true";
  
  if (!functionId) {
    return json({ 
      success: false, 
      errors: [{ message: "Function ID is required" }] 
    }, { status: 400 });
  }
  
  try {
    let response;
    
    if (customizationId) {
      // Update existing customization
      response = await admin.graphql(`
        mutation deliveryCustomizationUpdate($id: ID!, $deliveryCustomization: DeliveryCustomizationInput!) {
          deliveryCustomizationUpdate(id: $id, deliveryCustomization: $deliveryCustomization) {
            deliveryCustomization {
              id
              enabled
            }
            userErrors {
              field
              message
            }
          }
        }
      `, {
        variables: {
          id: customizationId,
          deliveryCustomization: {
            enabled: !currentlyEnabled
          }
        }
      });
    } else {
      // Create new customization
      response = await admin.graphql(`
        mutation deliveryCustomizationCreate($deliveryCustomization: DeliveryCustomizationInput!) {
          deliveryCustomizationCreate(deliveryCustomization: $deliveryCustomization) {
            deliveryCustomization {
              id
              enabled
            }
            userErrors {
              field
              message
            }
          }
        }
      `, {
        variables: {
          deliveryCustomization: {
            title: "Hide Shipping Methods",
            enabled: true,
            functionId: functionId,
            metafields: []
          }
        }
      });
    }

    const responseJson = await response.json();
    
    // Check for user errors
    const userErrors = customizationId 
      ? responseJson.data?.deliveryCustomizationUpdate?.userErrors 
      : responseJson.data?.deliveryCustomizationCreate?.userErrors;
      
    if (userErrors?.length > 0) {
      return json({
        success: false,
        errors: userErrors
      }, { status: 400 });
    }

    return json({
      success: true,
      customizationId: customizationId 
        ? responseJson.data?.deliveryCustomizationUpdate?.deliveryCustomization?.id
        : responseJson.data?.deliveryCustomizationCreate?.deliveryCustomization?.id,
      enabled: customizationId 
        ? responseJson.data?.deliveryCustomizationUpdate?.deliveryCustomization?.enabled
        : responseJson.data?.deliveryCustomizationCreate?.deliveryCustomization?.enabled
    });

  } catch (error) {
    console.error("Failed to update delivery customization:", error);
    return json({ 
      success: false, 
      errors: [{ message: "Failed to update delivery customization" }] 
    }, { status: 500 });
  }
};

export default function Index() {
  const { shop, cartPickerId, isConnected, themes, hideShippingFunctionId, functionEnabled, customizationId } = useLoaderData<typeof loader>();
  const [showThemes, setShowThemes] = useState(false);
  const fetcher = useFetcher();

  const getThemeEditorUrl = (themeId: string) => {
    const id = themeId.split('/').pop();
    return `https://${shop}/admin/themes/${id}/editor?context=apps&activateAppId=${cartPickerId}/cart-picker`;
  };

  const handleActivateExtension = async (themeId: string) => {
    const formData = new FormData();
    formData.append("themeId", themeId);
    
    fetcher.submit(formData, {
      method: "post",
      action: "/app"  // This will use the action in this route
    });
  };

  return (
    <Page title="Easy Ship">
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <div style={{ 
                padding: '20px', 
                background: 'linear-gradient(90deg, #f9fafb 0%, #f4f6f8 100%)',
                borderRadius: '8px',
                borderBottom: '1px solid #e1e3e5',
                 boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
              }}>
                <InlineStack align="center" gap="400">
                  <div style={{ fontSize: '32px' }}>🚚</div>
                  <div>
                    <Text variant="headingLg" as="h1">
                      Easy Ship - Courier Integration
                    </Text>
                    <Text variant="bodyMd" as="p">
                      Streamline your shipping with multiple courier services
                    </Text>
                  </div>
                </InlineStack>
              </div>
              
              <BlockStack gap="500">
                <div style={{ paddingTop: '20px' }}>
                <Banner
                  title="Currently Supporting Sameday Courier"
                  tone="info"
                >
                  <p>We're working on adding more courier services. Stay tuned for updates!</p>
                </Banner>
               </div>
                
                <div style={{ 
                  padding: '20px',
                  borderRadius: '8px',
                  backgroundColor: '#f1f8f5',
                  borderLeft: '4px solid #00848e'
                }}>
                  <BlockStack gap="300">
                    <InlineStack blockAlign="center" gap="300">
                      <div style={{ fontSize: '24px' }}>
                        🛒
                      </div>
                      <Text variant="headingMd" as="h2">
                        Activate Cart Extension
                      </Text>
                    </InlineStack>
                    
                    <Text variant="bodyMd" as="p">
                      Add the shipping picker to your checkout to let customers choose their preferred delivery option.
                    </Text>
                    
                    <div>
                      <Button
                        onClick={() => setShowThemes(!showThemes)}
                        variant="primary"
                      >
                        {showThemes ? 'Hide Themes' : 'Select Theme to Activate'}
                      </Button>
                    </div>
                    
                    {showThemes && (
                      <div style={{ marginTop: '16px' }}>
                        <Text variant="headingSm" as="h3" fontWeight="semibold">
                          Select a theme to activate the cart extension:
                        </Text>
                        <div style={{ marginTop: '8px' }}>
                          <ResourceList
                            resourceName={{ singular: 'theme', plural: 'themes' }}
                            items={themes}
                            renderItem={(theme) => {
                              const { id, name, role } = theme;
                              const isLive = role === 'main';
                              
                              return (
                                <ResourceItem
                                  id={id}
                                  accessibilityLabel={`Activate cart extension for ${name}`}
                                  onClick={() => {
                                    window.open(getThemeEditorUrl(id), '_blank');
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div style={{ fontSize: '24px' }}>
                                      {isLive ? '🟢' : '🎨'}
                                    </div>
                                    <div>
                                      <Text as="span" variant="bodyMd" fontWeight="bold">
                                        {name}
                                      </Text>
                                      {isLive && (
                                        <Text as="span" variant="bodySm" tone="success">
                                          Live theme
                                        </Text>
                                      )}
                                    </div>
                                  </div>
                                </ResourceItem>
                              );
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </BlockStack>
                </div>
                
                <div style={{ 
                  padding: '20px',
                  borderRadius: '8px',
                  backgroundColor: isConnected ? '#f1f8f5' : '#fdf8e3',
                  borderLeft: `4px solid ${isConnected ? '#00848e' : '#ffea8a'}`
                }}>
                  <BlockStack gap="300">
                    <InlineStack blockAlign="center" gap="300">
                      <div style={{ fontSize: '24px' }}>
                        {isConnected ? '✅' : '⚠️'}
                      </div>
                      <Text variant="headingMd" as="h2">
                        {isConnected ? 'Sameday Integration' : 'Start Sameday Integration'}
                      </Text>
                    </InlineStack>
                    
                    <Text variant="bodyMd" as="p">
                      {isConnected 
                        ? 'Your store is successfully connected to Sameday API. Manage your shipping settings.'
                        : 'Connect your Sameday account to enable shipping features.'}
                    </Text>
                    
                    <div>
                      <Button
                        url="/app/sameday/settings"
                        primary={!isConnected}
                      >
                        {isConnected ? 'Manage Sameday Settings' : 'Connect Now'}
                      </Button>
                    </div>
                  </BlockStack>
                </div>
                
                <div style={{ 
                  padding: '20px',
                  borderRadius: '8px',
                  backgroundColor: '#f1f8f5',
                  borderLeft: '4px solid #00848e',
                  marginBottom: '20px'
                }}>
                  <BlockStack gap="300">
                    <InlineStack blockAlign="center" gap="300">
                      <div style={{ fontSize: '24px' }}>⚙️</div>
                      <Text variant="headingMd" as="h2">
                        Shipping Function Control
                      </Text>
                        <div>
                          <Badge tone={functionEnabled ? "success" : "critical"}>
                            {functionEnabled ? "Enabled" : "Disabled"}
                          </Badge>
                        </div>
                    </InlineStack>
                    
                    <Text variant="bodyMd" as="p">
                      Enable or disable the function for hiding shipping methods.
                    </Text>
                    
                    <InlineStack gap="300" align="left">
                      <div>
                        <fetcher.Form method="post">
                          <input 
                            type="hidden" 
                            name="functionId" 
                            value={hideShippingFunctionId} 
                          />
                          <input 
                            type="hidden" 
                            name="customizationId" 
                            value={customizationId || ""} 
                          />
                          <input 
                            type="hidden" 
                            name="currentlyEnabled" 
                            value={functionEnabled.toString()} 
                          />
                          <Button
                            submit
                            primary
                          >
                            {functionEnabled ? "Disable" : "Enable"} Function
                          </Button>
                        </fetcher.Form>
                      </div>
                    </InlineStack>
                  </BlockStack>
                </div>
                
                <Divider />
                
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <Text variant="headingMd" as="h2">
                    Coming Soon
                  </Text>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'center', 
                    gap: '20px',
                    marginTop: '16px',
                    opacity: '0.6'
                  }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>📦</div>
                      <Text as="p">FAN Courier</Text>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>🚚</div>
                      <Text as="p">Cargus</Text>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>📄</div>
                      <Text as="p">Oblio</Text>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>🧾</div>
                      <Text as="p">Smart Bill</Text>
                    </div>
                  </div>
                </div>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
