import { useState, useCallback } from "react";
import { Outlet, useNavigate, useLocation } from "@remix-run/react";
import {
  Frame,
  Navigation,
  Page,
  LegacyCard,
  Icon
} from "@shopify/polaris";

// Custom icon components using emojis
const SettingsIcon = () => <span style={{ fontSize: '16px' }}>⚙️</span>;
const ServicesIcon = () => <span style={{ fontSize: '16px' }}>🚚</span>;
const PickupPointsIcon = () => <span style={{ fontSize: '16px' }}>📍</span>;
const AwbsIcon = () => <span style={{ fontSize: '16px' }}>📦</span>;

export default function SamedayPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine which menu item is selected based on the current path
  const getSelectedItem = () => {
    const path = location.pathname;
    if (path.includes('/app/sameday/settings')) return '/app/sameday/settings';
    if (path.includes('/app/sameday/services')) return '/app/sameday/services';
    if (path.includes('/app/sameday/pickup-points')) return '/app/sameday/pickup-points';
    if (path.includes('/app/sameday/awbs')) return '/app/sameday/awbs';
    return '/app/sameday/settings';
  };

  const navigationMarkup = (
    <Navigation location={getSelectedItem()}>
      <Navigation.Section
        title="Sameday"
        items={[
          {
            url: '/app/sameday/settings',
            label: 'Settings',
            icon: SettingsIcon,
            onClick: () => navigate('/app/sameday/settings')
          },
          {
            url: '/app/sameday/services',
            label: 'Services',
            icon: ServicesIcon,
            onClick: () => navigate('/app/sameday/services')
          },
          {
            url: '/app/sameday/pickup-points',
            label: 'Pickup Points',
            icon: PickupPointsIcon,
            onClick: () => navigate('/app/sameday/pickup-points')
          },
          {
            url: '/app/sameday/awbs',
            label: 'AWBs',
            icon: AwbsIcon,
            onClick: () => navigate('/app/sameday/awbs')
          },
        ]}
      />
    </Navigation>
  );

  return (
    <Frame navigation={navigationMarkup}>
      <Page fullWidth>
        <LegacyCard>
          <LegacyCard.Section>
            <Outlet />
          </LegacyCard.Section>
        </LegacyCard>
      </Page>
    </Frame>
  );
} 