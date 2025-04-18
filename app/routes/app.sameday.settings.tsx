import { useState } from "react";
import { json, redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { useActionData, useLoaderData, useSubmit, Form } from "@remix-run/react";
import {
  Page,
  LegacyCard,
  FormLayout,
  TextField,
  Button,
  Banner,
  Text,
  Layout,
  InlineStack,
  BlockStack,
  Box
} from "@shopify/polaris";
import { authenticate } from "app/shopify.server";
import { prisma } from "app/db.server";
import { SamedayClient, SamedayAuthenticateRequest } from "app/lib/sameday/client";

// Loader function to get current settings
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  
  // Get settings from database
  const settings = await prisma.samedaySettings.findUnique({
    where: { shop }
  });
  
  // If no settings exist, return default values
  if (!settings) {
    return json({
      settings: {
        username: "",
        password: "",
        token: null,
        isConnected: false
      },
      shop
    });
  }
  
  // Return existing settings
  return json({
    settings: {
      username: settings.username,
      password: "••••••••", // Don't send actual password back to client
      token: settings.token,
      isConnected: !!settings.token
    },
    shop
  });
};

// Action function to save settings
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  
  // Get form data
  const formData = await request.formData();
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const action = formData.get("action") as string;
  
  // Handle disconnect action
  if (action === "disconnect") {
    await prisma.samedaySettings.update({
      where: { shop },
      data: {
        token: null,
        expires: null
      }
    });
    
    return json({
      status: "success",
      message: "Successfully disconnected from Sameday API",
      isConnected: false
    });
  }
  
  try {
    // Test connection to Sameday API
    const client = new SamedayClient(
      username,
      password,
      process.env.SAME_DAY_API_URL || "http://localhost:5000",
      'Shopify App',
      '1.0.0'
    );
    
    // Authenticate with Sameday
    const authRequest = new SamedayAuthenticateRequest(username, password);
    const authResponse = await client.authenticate(authRequest);
    
    // Get token from response
    const token = authResponse.getToken();
    const expiresAt = authResponse.getExpiresAt();
    
    // Save settings to database
    await prisma.samedaySettings.upsert({
      where: { shop },
      update: {
        username,
        password,
        token,
        expires: expiresAt,
        updatedAt: new Date()
      },
      create: {
        shop,
        username,
        password,
        token,
        expires: expiresAt,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
    
    return json({
      status: "success",
      message: "Successfully connected to Sameday API",
      isConnected: true
    });
  } catch (error) {
    console.error("Error connecting to Sameday API:", error);
    
    return json({
      status: "error",
      message: error instanceof Error ? error.message : "Failed to connect to Sameday API",
      isConnected: false
    });
  }
};

export default function SamedaySettings() {
  const { settings, shop } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const submit = useSubmit();
  
  const [username, setUsername] = useState(settings.username);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    
    const formData = new FormData();
    formData.append("username", username);
    formData.append("password", password);
    formData.append("action", "connect");
    
    submit(formData, { method: "post" });
    setIsLoading(false);
  };
  
  const handleDisconnect = () => {
    setIsLoading(true);
    
    const formData = new FormData();
    formData.append("action", "disconnect");
    
    submit(formData, { method: "post" });
    setIsLoading(false);
  };
  
  return (
    <Page title="Sameday API Settings">
      <Layout>
        <Layout.Section>
          {actionData?.status === "success" && (
            <Banner tone="success" title="Success">
              <p>{actionData.message}</p>
            </Banner>
          )}
          
          {actionData?.status === "error" && (
            <Banner tone="critical" title="Connection failed">
              <p>{actionData.message}</p>
            </Banner>
          )}
          
          <LegacyCard sectioned>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Connect to Sameday API
              </Text>
              
              <Text variant="bodyMd" as="p">
                Enter your Sameday API credentials to connect your store to the Sameday shipping service.
              </Text>
              
              <Form method="post" onSubmit={handleSubmit}>
                <FormLayout>
                  <TextField
                    label="Username"
                    value={username}
                    onChange={setUsername}
                    autoComplete="off"
                    name="username"
                  />
                  
                  <TextField
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    type="password"
                    autoComplete="off"
                    name="password"
                    placeholder={settings.isConnected ? "••••••••" : ""}
                  />
                  
                  <div style={{ marginTop: '16px' }}>
                    <InlineStack gap="300" align="start">
                      <Button
                        tone="success"
                        submit
                        loading={isLoading}
                        disabled={!username || (!password && !settings.isConnected)}
                      >
                        {settings.isConnected ? "Update Connection" : "Connect to Sameday"}
                      </Button>
                      
                      {settings.isConnected && (
                        <Button
                          tone="critical"
                          onClick={handleDisconnect}
                          loading={isLoading}
                        >
                          Disconnect
                        </Button>
                      )}
                    </InlineStack>
                  </div>
                </FormLayout>
              </Form>
            </BlockStack>
          </LegacyCard>
        </Layout.Section>
        
        <Layout.Section>
          <LegacyCard sectioned>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Connection Status
              </Text>
              
              <div style={{ marginTop: '8px' }}>
                <Banner
                  tone={settings.isConnected ? "success" : "warning"}
                  title={settings.isConnected ? "Connected" : "Not Connected"}
                >
                  <p>
                    {settings.isConnected
                      ? `Your store is connected to Sameday API for shop: ${shop}`
                      : "Your store is not connected to Sameday API. Please enter your credentials to connect."}
                  </p>
                </Banner>
              </div>
            </BlockStack>
          </LegacyCard>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
