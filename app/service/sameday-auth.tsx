export async function authenticateSameday(username: string, password: string): Promise<string> {
  try {
    const response = await fetch('/sameday/auth', { // TODO replace here with the actual endpoint
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      throw new Error('Authentication failed.');
    }

    const data = await response.json();

    if (!data.token) {
      throw new Error('No token returned from server.');
    }

    // TODO save this in the DB...
    return data.token;
  } catch (error) {
    console.error('Auth error:', error);
    // throw error;

    // TODO (remove next 2 lines) FOR DEVELOPMENT ONLY!
    const fallbackToken = generateRandomToken();
    return fallbackToken;
  }
};

export async function signOutSameday(token: string): Promise<void> {
  // TODO...
};

function generateRandomToken(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}