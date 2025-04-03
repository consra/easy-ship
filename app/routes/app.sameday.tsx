import { useState, useCallback } from "react";
import { Outlet, useNavigate, useLocation } from "@remix-run/react";
import {
  Frame,
  Navigation,
  Page,
  LegacyCard,
  Icon
} from "@shopify/polaris";

// Custom icon components using emojis with larger size
const SettingsIcon = () => <span style={{ fontSize: '20px' }}>⚙️</span>;
const ServicesIcon = () => <span style={{ fontSize: '20px' }}>🚚</span>;
const PickupPointsIcon = () => <span style={{ fontSize: '20px' }}>📍</span>;
const AwbsIcon = () => <span style={{ fontSize: '20px' }}>📦</span>;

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

  // Custom navigation with increased spacing
  return (
    <Frame>
      <div style={{ display: 'flex', height: '100vh' }}>
        {/* Custom sidebar with more spacing */}
        <div style={{ 
          width: '240px', 
          backgroundColor: '#f4f6f8', 
          borderRight: '1px solid #dfe3e8',
          padding: '20px 0'
        }}>
          {/* Title with bottom margin for spacing */}
          <div style={{ 
            fontSize: '24px', 
            fontWeight: 'bold', 
            padding: '0 20px',
            marginBottom: '30px' 
          }}>
            Sameday
          </div>
          
          {/* Menu items with increased spacing */}
          <div>
            {/* Settings */}
            <div 
              style={{ 
                padding: '15px 20px',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: location.pathname.includes('/app/sameday/settings') ? '#e4e5e7' : 'transparent'
              }}
              onClick={() => navigate('/app/sameday/settings')}
            >
              <SettingsIcon />
              <span style={{ fontSize: '16px', marginLeft: '12px' }}>Settings</span>
            </div>
            
            {/* Services */}
            <div 
              style={{ 
                padding: '15px 20px',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: location.pathname.includes('/app/sameday/services') ? '#e4e5e7' : 'transparent'
              }}
              onClick={() => navigate('/app/sameday/services')}
            >
              <ServicesIcon />
              <span style={{ fontSize: '16px', marginLeft: '12px' }}>Services</span>
            </div>
            
            {/* Pickup Points */}
            <div 
              style={{ 
                padding: '15px 20px',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: location.pathname.includes('/app/sameday/pickup-points') ? '#e4e5e7' : 'transparent'
              }}
              onClick={() => navigate('/app/sameday/pickup-points')}
            >
              <PickupPointsIcon />
              <span style={{ fontSize: '16px', marginLeft: '12px' }}>Pickup Points</span>
            </div>
            
            {/* AWBs */}
            <div 
              style={{ 
                padding: '15px 20px',
                marginBottom: '15px',
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                backgroundColor: location.pathname.includes('/app/sameday/awbs') ? '#e4e5e7' : 'transparent'
              }}
              onClick={() => navigate('/app/sameday/awbs')}
            >
              <AwbsIcon />
              <span style={{ fontSize: '16px', marginLeft: '12px' }}>AWBs</span>
            </div>
          </div>
        </div>
        
        {/* Main content */}
        <div style={{ flex: 1, padding: '20px', overflow: 'auto' }}>
          <Page fullWidth>
            <LegacyCard>
              <LegacyCard.Section>
                <Outlet />
              </LegacyCard.Section>
            </LegacyCard>
          </Page>
        </div>
      </div>
    </Frame>
  );
} 