import { useState, useCallback } from "react";
import {
  Page,
  Layout,
  LegacyCard,
  FormLayout,
  TextField,
  Button,
  SettingToggle,
  Text,
  Divider
} from "@shopify/polaris";

export default function SamedaySettings() {
  const [apiKey, setApiKey] = useState('');
  const [username, setUsername] = useState('');
  const [active, setActive] = useState(true);

  const handleApiKeyChange = useCallback((value: string) => setApiKey(value), []);
  const handleUsernameChange = useCallback((value: string) => setUsername(value), []);
  const handleToggleActive = useCallback(() => setActive((active) => !active), []);

  const contentStatus = active ? 'Active' : 'Inactive';
  const textStatus = active ? 'Deactivate' : 'Activate';

  const handleSave = () => {
    console.log('Settings saved:', { apiKey, username, active });
    // Implement your save logic here
  };

  return (
    <Page title="Sameday Settings">
      <Layout>
        <Layout.Section>
          <LegacyCard sectioned>
            <FormLayout>
              <TextField
                label="API Key"
                value={apiKey}
                onChange={handleApiKeyChange}
                autoComplete="off"
                helpText="Enter your Sameday API key"
                requiredIndicator
              />
              
              <TextField
                label="Username"
                value={username}
                onChange={handleUsernameChange}
                autoComplete="off"
                helpText="Enter your Sameday username"
                requiredIndicator
              />
              
              <Divider />
              
              <SettingToggle
                action={{
                  content: textStatus,
                  onAction: handleToggleActive,
                }}
                enabled={active}
              >
                <Text fontWeight="bold" as="span">Sameday integration is {contentStatus}</Text>
              </SettingToggle>
              
              <div style={{ marginTop: '1rem' }}>
                <Button variant="primary" onClick={handleSave}>Save Settings</Button>
              </div>
            </FormLayout>
          </LegacyCard>
        </Layout.Section>
      </Layout>
    </Page>
  );
} 