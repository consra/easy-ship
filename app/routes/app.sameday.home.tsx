import {
  Button,
  FormLayout,
  Page,
  TextField,
  Text,
  Modal,
  Icon,
} from '@shopify/polaris';
import { EyeCheckMarkIcon, HideIcon } from '@shopify/polaris-icons';
import { Divider } from 'antd';
import { useState, useCallback } from 'react';
import { authenticateSameday } from '../service/sameday-auth';
import { useAuth } from 'app/context/AuthContext';

export default function SamedayHome() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { token, setToken, isAuthenticated } = useAuth();

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const handleUsernameChange = useCallback((value: string) => {
    if (!isAuthenticated) {
      setUsername(value);
      if (value.trim()) setUsernameError('');
    }
  }, [isAuthenticated]);

  const handlePasswordChange = useCallback((value: string) => {
    if (!isAuthenticated) {
      setPassword(value);
      if (value.trim()) setPasswordError('');
    }
  }, [isAuthenticated]);

  const handleAuthAction = async () => {
    if (isAuthenticated) {
      setShowSignOutModal(true);
      return;
    }

    let hasError = false;
    if (!username.trim()) {
      setUsernameError('Username is required.');
      hasError = true;
    }
    if (!password.trim()) {
      setPasswordError('Password is required.');
      hasError = true;
    }

    if (hasError) return;

    try {
      const token = await authenticateSameday(username, password);
      setToken(token);
    } catch (err) {
      setUsernameError('Invalid credentials');
      setPasswordError(' ');
    }
  };

  const handleConfirmSignOut = () => {
    setUsername('');
    setPassword('');
    setToken(null);
    setUsernameError('');
    setPasswordError('');
    setShowSignOutModal(false);
  };

  const handleCancelSignOut = () => {
    setShowSignOutModal(false);
  };

  return (
    <Page title="Authentication">
      <Text as="span" variant="bodySm">
        You need to be authenticated to use the app. Please enter your credentials.
      </Text>

      <Divider />

      <FormLayout>
        <TextField
          label="Username"
          value={username}
          onChange={handleUsernameChange}
          autoComplete="off"
          disabled={isAuthenticated}
          requiredIndicator
          error={usernameError}
        />
        <TextField
          label="Password"
          value={password}
          onChange={handlePasswordChange}
          autoComplete="off"
          type={showPassword ? 'text' : 'password'}
          disabled={isAuthenticated}
          requiredIndicator
          error={passwordError}
          suffix={
            !isAuthenticated && (
              <div onClick={togglePasswordVisibility} style={{ cursor: 'pointer' }}>
                <Icon source={showPassword ? EyeCheckMarkIcon : HideIcon} />
              </div>
            )
          }
        />

        <Button variant="primary" onClick={handleAuthAction}>
          {isAuthenticated ? 'Sign out' : 'Login'}
        </Button>

        {isAuthenticated && token && (
          <Text as="span" variant="bodySm" tone="subdued">
            You are now authenticated.
          </Text>
        )}
      </FormLayout>

      <Modal
        open={showSignOutModal}
        onClose={handleCancelSignOut}
        title="Confirm sign out"
        primaryAction={{
          content: 'Sign out',
          onAction: handleConfirmSignOut,
          destructive: true,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: handleCancelSignOut,
          },
        ]}
      >
        <Modal.Section>
          <Text as="p">Are you sure you want to sign out?</Text>
        </Modal.Section>
      </Modal>
    </Page>
  );
}
