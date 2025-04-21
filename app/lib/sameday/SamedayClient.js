/**
 * Class that handles HTTP request and response processing.
 */
class SamedayClient {
  static VERSION = '2.4.1';
  static API_HOST = 'https://api.sameday.ro';
  static KEY_TOKEN = 'token';
  static KEY_TOKEN_EXPIRES = 'expires_at';

  /**
   * SamedayClient constructor.
   *
   * @param {string} username
   * @param {string} password
   * @param {string|null} host
   * @param {string|null} platformName
   * @param {string|null} platformVersion
   * @param {Object|null} httpClientHandler
   * @param {Object|null} persistentDataHandler
   */
  constructor(
    username,
    password,
    host = null,
    platformName = null,
    platformVersion = null,
    httpClientHandler = null,
    persistentDataHandler = null
  ) {
    this.username = username;
    this.password = password;
    this.host = host || SamedayClient.API_HOST;
    this.platformName = platformName;
    this.platformVersion = platformVersion;
    this.httpClientHandler = httpClientHandler || this.createDefaultHttpClient();
    this.persistentDataHandler = persistentDataHandler || this.createDefaultPersistentDataHandler();
  }

  /**
   * Send a request to the Sameday API.
   *
   * @param {Object} request - The request object
   * @returns {Object} - The raw response
   * @throws {Error} - Various exceptions based on response status
   */
  async sendRequest(request) {
    const headers = { ...request.getHeaders() };
    headers['User-Agent'] = 'JS-SDK/' + SamedayClient.VERSION;

    if (this.platformName !== null && this.platformVersion !== null) {
      headers['X-Platform'] = `${this.platformName}/${this.platformVersion}`;
    }

    let url = this.host + request.getEndpoint();
    if (request.getQueryParams()) {
      const params = new URLSearchParams(request.getQueryParams()).toString();
      if (params !== '') {
        url += '?' + params;
      }
    }

    let try_count = 0;
    let rawResponse = null;

    while (++try_count) {
      if (request.isNeedAuth()) {
        headers['X-AUTH-TOKEN'] = await this.getToken();
      }

      rawResponse = await this.httpClientHandler.send(
        url,
        request.getMethod(),
        request.getBody() ? request.getBody().getBody() : '',
        headers,
        request.getTimeout()
      );

      const statusCode = rawResponse.getHttpStatusCode();

      if (statusCode >= 200 && statusCode < 300) {
        // Success.
        break;
      }

      if (statusCode >= 500 && statusCode < 600) {
        // Server error.
        throw new SamedayServerException(request, rawResponse);
      }

      if (try_count === 1 && [401, 403].includes(statusCode) && request.isNeedAuth()) {
        // First try and need auth, reset token.
        this.logout();
        continue;
      }

      // Throw exceptions based on status code.
      switch (statusCode) {
        case 400:
          throw new SamedayBadRequestException(request, rawResponse);
        case 401:
          throw new SamedayAuthorizationException(request, rawResponse);
        case 403:
          throw new SamedayAuthenticationException(request, rawResponse);
        case 404:
          throw new SamedayNotFoundException(request, rawResponse);
        default:
          throw new SamedayOtherException(request, rawResponse);
      }
    }

    return rawResponse;
  }

  /**
   * Attempt to login to the Sameday API.
   *
   * @returns {boolean} - Whether login was successful
   */
  async login() {
    try {
      await this.getToken(false);
      return true;
    } catch (e) {
      if (e instanceof SamedayAuthenticationException) {
        return false;
      }
      throw e;
    }
  }

  /**
   * Logout from the Sameday API.
   */
  logout() {
    this.persistentDataHandler.set(SamedayClient.KEY_TOKEN, null);
    this.persistentDataHandler.set(SamedayClient.KEY_TOKEN_EXPIRES, null);
  }

  /**
   * Get an authentication token.
   *
   * @param {boolean} usePersistentData - Whether to use persistent data
   * @returns {string} - The authentication token
   * @throws {Error} - If authentication fails
   */
  async getToken(usePersistentData = true) {
    if (usePersistentData) {
      const token = this.persistentDataHandler.get(SamedayClient.KEY_TOKEN);
      const expiresAt = this.persistentDataHandler.get(SamedayClient.KEY_TOKEN_EXPIRES);

      // Check if token is valid and not expired.
      if (token && expiresAt) {
        const expiresDate = new Date(expiresAt);
        if (expiresDate > new Date()) {
          return token;
        }
      }
    }

    // Check if username and password are set.
    if (this.username === '' || this.password === '') {
      throw new SamedaySDKException('Username or password not set.');
    }

    // No token found or expired, try to get new one.
    const authenticateRequest = new SamedayAuthenticateRequest(this.username, this.password);
    const rawResponse = await this.sendRequest(authenticateRequest.buildRequest());
    const response = new SamedayAuthenticateResponse(authenticateRequest, rawResponse);

    if (usePersistentData) {
      this.persistentDataHandler.set(SamedayClient.KEY_TOKEN, response.getToken());
      this.persistentDataHandler.set(
        SamedayClient.KEY_TOKEN_EXPIRES, 
        response.getExpiresAt().toISOString()
      );
    }

    return response.getToken();
  }

  /**
   * Create a default HTTP client.
   * 
   * @returns {Object} - The HTTP client
   */
  createDefaultHttpClient() {
    // This would be implemented with fetch or axios
    return {
      send: async (url, method, body, headers, timeout) => {
        const options = {
          method,
          headers,
          body: body || undefined,
          signal: timeout ? AbortSignal.timeout(timeout) : undefined
        };

        try {
          const response = await fetch(url, options);
          const responseText = await response.text();
          
          return {
            getHttpStatusCode: () => response.status,
            getBody: () => responseText,
            getHeaders: () => Object.fromEntries(response.headers.entries())
          };
        } catch (error) {
          throw new SamedayOtherException(null, {
            getHttpStatusCode: () => 0,
            getBody: () => error.message,
            getHeaders: () => ({})
          });
        }
      }
    };
  }

  /**
   * Create a default persistent data handler.
   * 
   * @returns {Object} - The persistent data handler
   */
  createDefaultPersistentDataHandler() {
    // This would be implemented with localStorage or sessionStorage
    const storage = {};
    
    return {
      get: (key) => storage[key] || null,
      set: (key, value) => {
        if (value === null) {
          delete storage[key];
        } else {
          storage[key] = value;
        }
      }
    };
  }
}

/**
 * Base exception for Sameday SDK
 */
class SamedaySDKException extends Error {
  constructor(message) {
    super(message);
    this.name = 'SamedaySDKException';
  }
}

/**
 * Exception for authentication errors
 */
class SamedayAuthenticationException extends SamedaySDKException {
  constructor(request, response) {
    super('Authentication failed');
    this.name = 'SamedayAuthenticationException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Exception for authorization errors
 */
class SamedayAuthorizationException extends SamedaySDKException {
  constructor(request, response) {
    super('Authorization failed');
    this.name = 'SamedayAuthorizationException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Exception for bad requests
 */
class SamedayBadRequestException extends SamedaySDKException {
  constructor(request, response) {
    super('Bad request');
    this.name = 'SamedayBadRequestException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Exception for not found errors
 */
class SamedayNotFoundException extends SamedaySDKException {
  constructor(request, response) {
    super('Resource not found');
    this.name = 'SamedayNotFoundException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Exception for server errors
 */
class SamedayServerException extends SamedaySDKException {
  constructor(request, response) {
    super('Server error');
    this.name = 'SamedayServerException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Exception for other errors
 */
class SamedayOtherException extends SamedaySDKException {
  constructor(request, response) {
    super('Unknown error');
    this.name = 'SamedayOtherException';
    this.request = request;
    this.response = response;
  }
}

/**
 * Request for authentication
 */
class SamedayAuthenticateRequest {
  constructor(username, password) {
    this.username = username;
    this.password = password;
  }

  buildRequest() {
    return {
      getEndpoint: () => '/api/authenticate',
      getMethod: () => 'POST',
      getHeaders: () => ({ 'Content-Type': 'application/json' }),
      getBody: () => ({
        getBody: () => JSON.stringify({
          username: this.username,
          password: this.password
        })
      }),
      getQueryParams: () => ({}),
      getTimeout: () => 30000,
      isNeedAuth: () => false
    };
  }
}

/**
 * Response for authentication
 */
class SamedayAuthenticateResponse {
  constructor(request, rawResponse) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  parseResponse() {
    const body = JSON.parse(this.rawResponse.getBody());
    this.token = body.token;
    
    // Calculate expiration date (typically 24 hours from now)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    this.expiresAt = expiresAt;
  }

  getToken() {
    return this.token;
  }

  getExpiresAt() {
    return this.expiresAt;
  }
}

export {
  SamedayClient,
  SamedaySDKException,
  SamedayAuthenticationException,
  SamedayAuthorizationException,
  SamedayBadRequestException,
  SamedayNotFoundException,
  SamedayServerException,
  SamedayOtherException,
  SamedayAuthenticateRequest,
  SamedayAuthenticateResponse
};
