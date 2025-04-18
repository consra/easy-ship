/**
 * Class that handles HTTP request and response processing.
 */
import { SamedayGetPickupPointsRequest, SamedayGetPickupPointsResponse } from './requests/pickup-points';

interface RawResponse {
  getBody: () => string;
  getStatusCode: () => number;
  getHeaders: () => Record<string, string>;
}

export class SamedayClient {
  static VERSION = '2.4.1';
  static API_HOST = 'https://api.sameday.ro';
  static KEY_TOKEN = 'token';
  static KEY_TOKEN_EXPIRES = 'expires_at';

  private username: string;
  private password: string;
  private host: string;
  private platformName: string | null;
  private platformVersion: string | null;
  private httpClientHandler: any;
  private persistentDataHandler: any;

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
    username: string,
    password: string,
    host: string | null = null,
    platformName: string | null = null,
    platformVersion: string | null = null,
    httpClientHandler: any = null,
    persistentDataHandler: any = null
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
   * Get pickup points
   * 
   * @param {SamedayGetPickupPointsRequest} request - The request object
   * @returns {Promise<SamedayGetPickupPointsResponse>} - The response
   */
  async getPickupPoints(request: SamedayGetPickupPointsRequest): Promise<SamedayGetPickupPointsResponse> {
    const rawResponse = await this.sendRequest(request.buildRequest());
    return new SamedayGetPickupPointsResponse(request, rawResponse);
  }

  /**
   * Send a request to the Sameday API.
   *
   * @param {Object} request - The request object
   * @returns {Object} - The raw response
   * @throws {Error} - Various exceptions based on response status
   */
  async sendRequest(request: any): Promise<any> {
    const headers: Record<string, string> = { ...request.getHeaders() };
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

      try {
        const response = await fetch(url, {
          method: request.getMethod(),
          headers: headers,
          body: request.getBody() ? request.getBody().getBody() : null,
          // @ts-ignore - timeout is not in the standard fetch options but we'll keep it
          timeout: request.getTimeout()
        });

        const responseText = await response.text();
        
        rawResponse = {
          getBody: () => responseText,
          getStatusCode: () => response.status,
          getHeaders: () => Object.fromEntries(response.headers.entries())
        };

        if (response.ok) {
          break;
        }

        // Handle various error responses
        if (response.status === 401) {
          // Clear token and try again if unauthorized
          this.persistentDataHandler.clear(SamedayClient.KEY_TOKEN);
          this.persistentDataHandler.clear(SamedayClient.KEY_TOKEN_EXPIRES);
          
          if (try_count < 2) {
            continue;
          }
          
          throw new SamedayAuthenticationException(
            'Authentication exception',
            rawResponse
          );
        }

        if (response.status === 403) {
          throw new SamedayAuthorizationException(
            'Authorization exception',
            rawResponse
          );
        }

        if (response.status === 404) {
          throw new SamedayNotFoundException(
            'Resource not found',
            rawResponse
          );
        }

        if (response.status === 400) {
          throw new SamedayBadRequestException(
            'Bad request',
            rawResponse
          );
        }

        if (response.status >= 500) {
          throw new SamedayServerException(
            'Server error',
            rawResponse
          );
        }

        throw new SamedayOtherException(
          'Other exception',
          rawResponse
        );
      } catch (e) {
        if (e instanceof SamedaySDKException) {
          throw e;
        }

        throw new SamedayServerException(
          e instanceof Error ? e.message : 'Unknown error',
          null
        );
      }
    }

    return rawResponse;
  }

  /**
   * Get the authentication token.
   *
   * @returns {string} - The authentication token
   */
  private async getToken(): Promise<string> {
    // Check if we have a valid token
    const token = this.persistentDataHandler.get(SamedayClient.KEY_TOKEN);
    const expiresAt = this.persistentDataHandler.get(SamedayClient.KEY_TOKEN_EXPIRES);

    if (token && expiresAt) {
      const expiresAtDate = new Date(expiresAt);
      if (expiresAtDate > new Date()) {
        return token;
      }
    }

    // Get a new token
    const request = new SamedayAuthenticateRequest(this.username, this.password);
    const rawResponse = await this.sendRequest(request.buildRequest());
    const response = new SamedayAuthenticateResponse(request, rawResponse);

    // Save the token
    this.persistentDataHandler.set(SamedayClient.KEY_TOKEN, response.getToken());
    this.persistentDataHandler.set(SamedayClient.KEY_TOKEN_EXPIRES, response.getExpiresAt().toISOString());

    return response.getToken();
  }

  /**
   * Create a default HTTP client handler.
   *
   * @returns {Object} - The HTTP client handler
   */
  private createDefaultHttpClient(): any {
    return {
      send: async (url: string, options: any) => {
        const response = await fetch(url, options);
        return {
          getBody: async () => await response.text(),
          getStatusCode: () => response.status,
          getHeaders: () => Object.fromEntries(response.headers.entries())
        };
      }
    };
  }

  /**
   * Create a default persistent data handler.
   *
   * @returns {Object} - The persistent data handler
   */
  private createDefaultPersistentDataHandler(): any {
    const data: Record<string, string> = {};
    
    return {
      get: (key: string) => data[key],
      set: (key: string, value: string) => { data[key] = value; },
      clear: (key: string) => { delete data[key]; }
    };
  }
  
  /**
   * Get available services
   * 
   * @param {Object} request - SamedayGetServicesRequest instance
   * @returns {Promise<Object>} - SamedayGetServicesResponse instance
   */
  async getServices(request: any): Promise<SamedayGetServicesResponse> {
    const rawResponse = await this.sendRequest(request.buildRequest());
    return new SamedayGetServicesResponse(request, rawResponse);
  }

  /**
   * Authenticate with Sameday API
   * 
   * @param {SamedayAuthenticateRequest} request - The authentication request
   * @returns {Promise<SamedayAuthenticateResponse>} - The authentication response
   */
  async authenticate(request: SamedayAuthenticateRequest): Promise<SamedayAuthenticateResponse> {
    const rawResponse = await this.sendRequest(request.buildRequest());
    return new SamedayAuthenticateResponse(request, rawResponse);
  }
}

/**
 * Base exception for SDK errors.
 */
export class SamedaySDKException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SamedaySDKException';
  }
}

/**
 * Exception for authentication errors.
 */
export class SamedayAuthenticationException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayAuthenticationException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Exception for authorization errors.
 */
export class SamedayAuthorizationException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayAuthorizationException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Exception for bad request errors.
 */
export class SamedayBadRequestException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayBadRequestException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Exception for not found errors.
 */
export class SamedayNotFoundException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayNotFoundException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Exception for server errors.
 */
export class SamedayServerException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayServerException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Exception for other errors.
 */
export class SamedayOtherException extends SamedaySDKException {
  rawResponse: any;
  
  constructor(message: string, rawResponse: any) {
    super(message);
    this.name = 'SamedayOtherException';
    this.rawResponse = rawResponse;
  }
}

/**
 * Request for authentication
 */
export class SamedayAuthenticateRequest {
  private username: string;
  private password: string;
  
  constructor(username: string, password: string) {
    this.username = username;
    this.password = password;
  }

  buildRequest(): any {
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
export class SamedayAuthenticateResponse {
  private request: SamedayAuthenticateRequest;
  private rawResponse: any;
  private token: string = '';
  private expiresAt: Date = new Date();
  
  constructor(request: SamedayAuthenticateRequest, rawResponse: any) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private parseResponse(): void {
    const body = JSON.parse(this.rawResponse.getBody());
    this.token = body.token;
    
    // Calculate expiration date (typically 24 hours from now)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    this.expiresAt = expiresAt;
  }

  getToken(): string {
    return this.token;
  }

  getExpiresAt(): Date {
    return this.expiresAt;
  }
}

/**
 * Response for services
 */
export class SamedayGetServicesResponse {
  private request: any;
  private rawResponse: RawResponse;
  private services: any[] = [];
  private meta: any = {};
  
  constructor(request: any, rawResponse: RawResponse) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private parseResponse(): void {
    const body = JSON.parse(this.rawResponse.getBody());
    this.services = body.data || [];
    this.meta = body.meta || {};
  }

  getServices(): any[] {
    return this.services;
  }

  getMeta(): any {
    return this.meta;
  }
} 