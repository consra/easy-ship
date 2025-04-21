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
  
  return json({
    shop: session.shop,
    cartPickerId: process.env.SHOPIFY_CART_PICKER_ID,
    isConnected: !!settings?.token,
    themes
  });
};

export default function Index() {
  const { shop, cartPickerId, isConnected, themes } = useLoaderData<typeof loader>();
  const [showThemes, setShowThemes] = useState(false);

  const getThemeEditorUrl = (themeId: string) => {
    const id = themeId.split('/').pop();
    return `https://${shop}/admin/themes/${id}/editor?context=apps&activateAppId=${cartPickerId}/cart-picker`;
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
                borderRadius: '8px 8px 0 0',
                borderBottom: '1px solid #e1e3e5'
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
              
              <BlockStack gap="500" padding="500">
                <Banner
                  title="Currently Supporting Sameday Courier"
                  tone="info"
                >
                  <p>We're working on adding more courier services. Stay tuned for updates!</p>
                </Banner>
                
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
                        primary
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
                                      <Text variant="bodyMd" fontWeight="bold">
                                        {name}
                                      </Text>
                                      {isLive && (
                                        <Text variant="bodySm" color="success">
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
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>🚛</div>
                      <Text as="p">DHL</Text>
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
