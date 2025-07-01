/**
 * Class that handles HTTP request and response processing.
 */
import { SamedayGetAwbsRequest, SamedayGetAwbsResponse } from './requests/awbs';
import { SamedayGetPickupPointsRequest, SamedayGetPickupPointsResponse } from './requests/pickup-points';
import { SamedayGetServicesRequest, SamedayGetServicesResponse } from './requests/services';
import { SamedayPostAwbRequest, SamedayPostAwbResponse } from './requests/post-awb';
import { PrismaPersistentDataHandler } from './prisma-handler';

export class SamedayClient {
  static VERSION = '2.4.1';
  static API_HOST = 'https://samedayapp.sameday.ro';

  private username: string;
  private password: string;
  private host: string;
  private platformName: string | null;
  private platformVersion: string | null;
  private persistentDataHandler: PrismaPersistentDataHandler;

  /**
   * SamedayClient constructor.
   *
   * @param {string} username
   * @param {string} password
   * @param {string|null} host
   * @param {string|null} platformName
   * @param {string|null} platformVersion
   * @param {Object|null} persistentDataHandler
   */
  constructor(
    username: string,
    password: string,
    host: string | null = null,
    platformName: string | null = null,
    platformVersion: string | null = null,
    shop: string
  ) {
    this.username = username;
    this.password = password;
    this.host = host || SamedayClient.API_HOST;
    this.platformName = platformName;
    this.platformVersion = platformVersion;
    this.persistentDataHandler = new PrismaPersistentDataHandler(shop);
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
   * Get AWBs
   * 
   * @param {SamedayGetAwbsRequest} request
   * @returns {Promise<SamedayGetAwbsResponse>}
   */
  async getAWBs(request: SamedayGetAwbsRequest): Promise<SamedayGetAwbsResponse> {
    const rawResponse = await this.sendRequest(request.buildRequest());
    return new SamedayGetAwbsResponse(request, rawResponse);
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
        headers['X-Auth-Token'] = await this.getToken();
      }

      try {
        console.log(headers);
        console.log(url);
        console.log(request.getBody());
        console.log(request.getMethod());
        console.log(request.getTimeout());
        console.log(request.getQueryParams());
        console.log(request.getEndpoint());

        const response = await fetch(url, {
          method: request.getMethod(),
          headers: headers,
          body: request.getBody() ? request.getBody().getBody() : null,
          // @ts-ignore - timeout is not in the standard fetch options but we'll keep it
          timeout: request.getTimeout()
        });

        const responseText = await response.text();

        console.log('===================response');
        console.log(responseText);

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
          this.persistentDataHandler.clear();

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
    const { token, expires } = await this.persistentDataHandler.get();

    if (token && expires) {
      const expiresAtDate = new Date(expires);
      if (expiresAtDate > new Date()) {
        return token;
      }
    }

    // Get a new token
    const request = new SamedayAuthenticateRequest(this.username, this.password);
    const rawResponse = await this.sendRequest(request.buildRequest());
    const response = new SamedayAuthenticateResponse(rawResponse);

    // Save the token
    this.persistentDataHandler.set(response.getToken(), response.getExpiresAt());

    return response.getToken();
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
    return new SamedayAuthenticateResponse(rawResponse);
  }

  /**
    * Post a new AWB as a form (application/x-www-form-urlencoded)
    * 
    * @param {string} endpoint - The endpoint to post to (e.g. '/client/awb/orderID')
    * @param {Record<string, any>} formData  
    * @returns {Promise<any>}
    */
  async postFormAwb(endpoint: string, formData: Record<string, any>): Promise<any> {

    console.log("\n==================== [POST FORM AWB START] ====================\n");

    // Serialize formData to application/x-www-form-urlencoded
    const params = new URLSearchParams();

    // Helper to flatten nested objects/arrays using bracket notation
    function appendFormData(data: any, prefix = '') {
      if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
        for (const key in data) {
          appendFormData(data[key], prefix ? `${prefix}[${key}]` : key);
        }
      } else if (Array.isArray(data)) {
        data.forEach((value, idx) => {
          appendFormData(value, `${prefix}[${idx}]`);
        });
      } else if (data !== undefined && data !== null) {
        params.append(prefix, String(data));
      }
    }

    appendFormData(formData);

    const url = this.host + endpoint;
    console.log(`🌐🌐🌐 [POST FORM AWB] URL: ${url}`);

    const headers: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };

    // If you need authentication, add token here
    headers['X-Auth-Token'] = await this.getToken();
    console.log("📝 [POST FORM AWB] BODY:", params.toString());
    console.log("📝 [POST FORM AWB] HEADERS:", headers);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: params.toString(),
      // @ts-ignore
      timeout: 30000
    });

    console.log(`📬 [POST FORM AWB] Response status: ${response.status}`);

    const responseText = await response.text();
    console.log("📦 [POST FORM AWB] Response body:", responseText);

    console.log("\n==================== ✅ [POST FORM AWB END] =====================\n");

    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      body: responseText
    };
  }

  /**
   * Post a new AWB
   * 
   * @param {SamedayPostAwbRequest} request - The request object
   * @returns {Promise<SamedayPostAwbResponse>} - The response
   */
  async postAwb(request: SamedayPostAwbRequest): Promise<SamedayPostAwbResponse> {
    const rawResponse = await this.sendRequest(request.buildRequest());
    return new SamedayPostAwbResponse(request, rawResponse);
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
      getHeaders: () => ({
        'X-Auth-Username': this.username,
        'X-Auth-Password': this.password
      }),
      getBody: () => ({
        getBody: () => null
      }),
      getQueryParams: () => ({
        'remember_me': 1
      }),
      getTimeout: () => 30000,
      isNeedAuth: () => false
    };
  }
}

/**
 * Response for authentication
 */
export class SamedayAuthenticateResponse {
  private rawResponse: any;
  private token: string = '';
  private expireAt: Date = new Date();

  constructor(rawResponse: any) {
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private parseResponse(): void {
    const body = JSON.parse(this.rawResponse.getBody());
    this.token = body.token;

    // Parse and validate the expiration date
    const expireAt = new Date(body.expire_at);
    if (isNaN(expireAt.getTime())) {
      // If invalid date, set to 12 hours from now
      const fallbackDate = new Date();
      fallbackDate.setHours(fallbackDate.getHours() + 12);
      this.expireAt = fallbackDate;
    } else {
      this.expireAt = expireAt;
    }
  }

  getToken(): string {
    return this.token;
  }

  getExpiresAt(): Date {
    return this.expireAt;
  }
}
