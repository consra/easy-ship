import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { Form, useActionData, useLoaderData, useSubmit } from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  FormLayout,
  InlineStack,
  Layout,
  Page,
  Text,
  TextField
} from "@shopify/polaris";
import { SamedayAuthenticateRequest, SamedayClient } from "app/lib/sameday/client";
import { SamedaySettingsInput, SettingsService } from "app/service/settings.service";
import { authenticate } from "app/shopify.server";
import { useState } from "react";

// Loader function to get current settings
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  const settingsService = new SettingsService(shop);

  // Get settings from database
  const settings = await settingsService.getSettings();

  // If no settings exist, return default values
  if (!settings) {
    return Response.json({
      settings: {
        username: "",
        password: "",
        isConnected: false
      },
      shop
    });
  }

  // Return existing settings
  return Response.json({
    settings: {
      username: settings.username,
      password: "••••••••", // Don't send actual password back to client
      isConnected: !!settings.token
    },
    shop
  });
};

// Action function to save settings
export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  // Get form data
  const formData = await request.formData();
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const action = formData.get("action") as string;

  const settingsService = new SettingsService(shop);

  // Handle disconnect action
  if (action === "disconnect") {
    await settingsService.deleteToken();

    return Response.json({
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
      process.env.SAME_DAY_API_URL || "https://sameday-api.demo.zitec.com",
      'Shopify App',
      '1.0.0',
      shop
    );

    // Authenticate with Sameday API
    const authRequest = new SamedayAuthenticateRequest(username, password);
    const authResponse = await client.authenticate(authRequest);

    // Get token from response
    const token = authResponse.getToken();
    const expiresAt = authResponse.getExpiresAt();

    const samedaySettingsInput: SamedaySettingsInput = {
      shop,
      username,
      password,
      token,
      expires: expiresAt
    }
    await settingsService.upsertSettings(samedaySettingsInput);

    return Response.json({
      status: "success",
      message: "Successfully connected to Sameday API",
      isConnected: true
    });
  } catch (error) {
    console.error("Error connecting to Sameday API:", error);

    return Response.json({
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
          <div style={{ marginBottom: '16px' }}>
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
          </div>

          <Card>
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
                    disabled={settings.isConnected}
                  />

                  <TextField
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    type="password"
                    autoComplete="off"
                    name="password"
                    placeholder={settings.isConnected ? "••••••••" : ""}
                    disabled={settings.isConnected}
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
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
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
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
