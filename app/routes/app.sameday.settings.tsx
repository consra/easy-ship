import {
  BlockStack,
  Button,
  CalloutCard,
  ChoiceList,
  Divider,
  FormLayout,
  Icon,
  Layout,
  Page,
  Select,
  Text,
  TextField,
  Tooltip
} from '@shopify/polaris';
import { QuestionCircleIcon } from '@shopify/polaris-icons';
import { useCallback, useState } from 'react';

type SettingsProps = {
  title: string;
};

export default function SamedaySettings() {
  const [enabled, setEnabled] = useState(true);
  const [selectedLabel, setSelectedLabel] = useState('A4');
  const [useEstimatedCost, setUseEstimatedCost] = useState(false);
  const [gatewayName, setGatewayName] = useState('');
  const [maxItems, setMaxItems] = useState('');
  const [errors, setErrors] = useState<{ gatewayName?: string; maxItems?: string }>({});

  const handleGatewayNameChange = useCallback((value: string) => setGatewayName(value), []);
  const handleToggleEnabled = useCallback(() => setEnabled((value) => !value), []);
  const handleMaxItemsChange = useCallback((value: string) => {
    if (value === '') {
      setMaxItems(value);
    } else {
      setMaxItems(Number(value).toString());
    }
  }, []);

  const labelOptions = [
    { label: 'A4', value: 'A4' },
    { label: 'A6', value: 'A6' },
  ];

  const handleSelectLabelChange = useCallback(
    (value: string) => setSelectedLabel(value),
    [],
  );

  const textStatus = enabled ? 'Disable' : 'Enable';

  const handleSave = () => {
    let isValid = true;
    const newErrors: { gatewayName?: string; maxItems?: string } = {};

    if (!gatewayName) {
      newErrors.gatewayName = 'Gateway name is required';
      isValid = false;
    }

    if (!maxItems || isNaN(Number(maxItems)) || Number(maxItems) < 1 || Number(maxItems) > 100) {
      newErrors.maxItems = 'Max items must be a number between 1 and 100';
      isValid = false;
    }

    setErrors(newErrors);

    if (!isValid) {
      return;
    }

    console.log('Saving shipping settings...', {
      enabled,
      selectedLabel,
      useEstimatedCost,
      gatewayName,
      maxItems,
    });

    // TODO save settings to the DB (?)
  };

  return (
    <Page title={"Settings"}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1rem' }}>
        <Layout>
          <Layout.Section>
            <FormLayout>

              <Text variant="headingMd" as="h6">
                Shipping Details
              </Text>

              <Select
                label="Label format"
                options={labelOptions}
                onChange={handleSelectLabelChange}
                value={selectedLabel}
                helpText={selectedLabel === 'A4' ? '210mm x 297mm' : selectedLabel === 'A6' ? '105mm x 148mm' : ''}
              />

              <ChoiceList
                title="Do you want to use the estimated cost?"
                choices={[
                  { label: 'No', value: 'false' },
                  { label: 'Yes', value: 'true' },
                ]}
                selected={[useEstimatedCost ? 'true' : 'false']}
                onChange={(value) => setUseEstimatedCost(value[0] === 'true')}
              />

              <TextField
                label="Cod gateway name"
                value={gatewayName}
                onChange={handleGatewayNameChange}
                autoComplete="off"
                requiredIndicator
                helpText="This value must coincide with the name of the gateway related to the Cash on delivery (COD) service."
                error={errors.gatewayName}
              />

              <div style={{ display: 'flex' }}>
                <TextField
                  label="Locker max items"
                  type="number"
                  value={maxItems}
                  onChange={handleMaxItemsChange}
                  min={1}
                  max={100}
                  step={1}
                  autoComplete="off"
                  requiredIndicator
                  error={errors.maxItems}
                />
                <Tooltip content="The maximum number of items accepted inside the locker of easyBox terminal. Must be between 1 and 100.">
                  <div style={{ marginLeft: '8px', display: 'inline-flex', alignItems: 'center' }}>
                    <Icon source={QuestionCircleIcon} />
                  </div>
                </Tooltip>
              </div>

              <Divider />

              <CalloutCard title={`${textStatus} the Sameday integration.`} illustration={'https://cdn.sameday.ro/c2c/prod/logo-sameday.svg'}
                primaryAction={{
                  content: textStatus,
                  onAction: () => handleToggleEnabled()
                }}>
                <BlockStack gap="500">
                  <BlockStack gap="500">
                    <Text as="p" variant="bodyMd">
                      The Sameday shipping option allows you to ceva ceva altceva...
                    </Text>
                  </BlockStack>
                </BlockStack>
              </CalloutCard>

              <div style={{ marginTop: '1rem' }}>
                <Button variant="primary" onClick={handleSave}>Save</Button>
              </div>
            </FormLayout>
          </Layout.Section>
        </Layout>
      </div>
    </Page>
  );
};
