import { Outlet, useLocation, useNavigate, useLoaderData } from "@remix-run/react";
import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { Card, Frame, Page } from "@shopify/polaris";
import { authenticate } from "app/shopify.server";
import { prisma } from "app/db.server";

// Custom icon components using emojis with larger size
const SettingsIcon = () => <span style={{ fontSize: '20px' }}>⚙️</span>;
const ServicesIcon = () => <span style={{ fontSize: '20px' }}>🚚</span>;
const PickupPointsIcon = () => <span style={{ fontSize: '20px' }}>📍</span>;
const AwbsIcon = () => <span style={{ fontSize: '20px' }}>📦</span>;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = session.shop;
  
  // Get settings from database to check if connected
  const settings = await prisma.samedaySettings.findUnique({
    where: { shop }
  });
  
  return json({
    isConnected: !!settings?.token
  });
};

export default function SamedayPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isConnected } = useLoaderData<typeof loader>();

  const menuItems = [
    {
      label: 'Settings',
      path: '/app/sameday/settings',
      icon: <SettingsIcon />,
      alwaysEnabled: true // Settings should always be accessible
    },
    {
      label: 'Services',
      path: '/app/sameday/services',
      icon: <ServicesIcon />,
      alwaysEnabled: false
    },
    {
      label: 'Pickup Points',
      path: '/app/sameday/pickup-points',
      icon: <PickupPointsIcon />,
      alwaysEnabled: false
    },
    {
      label: 'AWBs',
      path: '/app/sameday/awbs',
      icon: <AwbsIcon />,
      alwaysEnabled: false
    },
  ];

  const renderMenuItem = (item: { 
    label: string, 
    path: string, 
    icon: React.ReactNode,
    alwaysEnabled: boolean
  }) => {
    const isEnabled = item.alwaysEnabled || isConnected;
    
    return (
      <div
        key={item.path}
        style={{
          padding: '15px 20px',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          cursor: isEnabled ? 'pointer' : 'not-allowed',
          backgroundColor: location.pathname.includes(item.path) ? '#e4e5e7' : 'transparent',
          color: isEnabled ? 'inherit' : '#c4c4c4',
        }}
        onClick={() => {
          if (isEnabled) {
            navigate(item.path);
          }
        }}
        title={!isEnabled ? 'You must connect to Sameday API first to access this section.' : ''}
        aria-disabled={!isEnabled}
      >
        {item.icon}
        <span style={{ fontSize: '16px', marginLeft: '12px' }}>{item.label}</span>
      </div>
    );
  };

  return (
    <Frame>
      <div style={{ display: 'flex', height: '100vh' }}>
        <div
          style={{
            width: '240px',
            backgroundColor: '#f4f6f8',
            borderRight: '1px solid #dfe3e8',
            padding: '20px 0'
          }}
        >
          <div
            style={{
              fontSize: '24px',
              fontWeight: 'bold',
              padding: '0 20px',
              marginBottom: '30px',
              cursor: 'pointer',
            }}
            onClick={() => navigate('/app/sameday/settings')}
          >
            Sameday
          </div>

          {/* Render all menu items */}
          <div>
            {menuItems.map(renderMenuItem)}
          </div>
          
          {/* Connection status indicator */}
          <div style={{ 
            padding: '15px 20px', 
            borderTop: '1px solid #dfe3e8',
            marginTop: '20px'
          }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center',
              fontSize: '14px',
              color: isConnected ? '#108043' : '#bf0711'
            }}>
              <span style={{ 
                height: '10px', 
                width: '10px', 
                borderRadius: '50%', 
                backgroundColor: isConnected ? '#108043' : '#bf0711',
                display: 'inline-block',
                marginRight: '8px'
              }}></span>
              {isConnected ? 'Connected' : 'Not Connected'}
            </div>
          </div>
        </div>

        {/* Main content on the right side */}
        <div style={{ flex: 1, padding: '20px', overflow: 'auto' }}>
          <Page fullWidth>
            <Card>
              <Outlet />
            </Card>
          </Page>
        </div>
      </div>
    </Frame>
  );
}
