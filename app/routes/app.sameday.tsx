import { Outlet, useLocation, useNavigate } from "@remix-run/react";
import { Card, Frame, Page } from "@shopify/polaris";
import { useAuth } from "app/context/AuthContext";

// Custom icon components using emojis with larger size
const SettingsIcon = () => <span style={{ fontSize: '20px' }}>⚙️</span>;
const ServicesIcon = () => <span style={{ fontSize: '20px' }}>🚚</span>;
const PickupPointsIcon = () => <span style={{ fontSize: '20px' }}>📍</span>;
const AwbsIcon = () => <span style={{ fontSize: '20px' }}>📦</span>;

export default function SamedayPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const menuItems = [
    {
      label: 'Settings',
      path: '/app/sameday/settings',
      icon: <SettingsIcon />,
    },
    {
      label: 'Services',
      path: '/app/sameday/services',
      icon: <ServicesIcon />,
    },
    {
      label: 'Pickup Points',
      path: '/app/sameday/pickup-points',
      icon: <PickupPointsIcon />,
    },
    {
      label: 'AWBs',
      path: '/app/sameday/awbs',
      icon: <AwbsIcon />,
    },
  ];

  const renderMenuItem = (item: { label: string, path: string, icon: React.ReactNode }) => (
    <div
      key={item.path}
      style={{
        padding: '15px 20px',
        marginBottom: '15px',
        display: 'flex',
        alignItems: 'center',
        cursor: !isAuthenticated ? 'not-allowed' : 'pointer',
        backgroundColor: isAuthenticated && location.pathname.includes(item.path) ? '#e4e5e7' : 'transparent',
        color: !isAuthenticated ? '#c4c4c4' : 'inherit',
      }}
      onClick={() => {
        if (isAuthenticated) {
          navigate(item.path);
        }
      }}
      title={!isAuthenticated ? 'You must be authenticated to access this section.' : ''}
      aria-disabled={!isAuthenticated}
    >
      {item.icon}
      <span style={{ fontSize: '16px', marginLeft: '12px' }}>{item.label}</span>
    </div>
  );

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
            onClick={() => navigate('/app/sameday/home')}
          >
            Sameday
          </div>

          {/* Render all menu items */}
          <div>
            {menuItems.map(renderMenuItem)}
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
