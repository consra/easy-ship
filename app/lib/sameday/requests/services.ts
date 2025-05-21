/**
 * Request to get services list.
 */
export class SamedayGetServicesRequest {
  private page: number;
  private countPerPage: number;
  /**
   * SamedayGetServicesRequest constructor.
   *
   * @param {number} page - The page number (default: 1)
   * @param {number} countPerPage - The number of items per page (default: 20)
   */
  constructor(page = 1, countPerPage = 20) {
    this.page = page;
    this.countPerPage = countPerPage;
  }

  /**
   * Build the request object
   * 
   * @returns {Object} The request object
   */
  buildRequest(): {
    isNeedAuth: () => boolean;
    getMethod: () => string;
    getEndpoint: () => string;
    getQueryParams: () => { page: number; countPerPage: number };
    getBody: () => null;
    getHeaders: () => Record<string, never>;
    getTimeout: () => number;
  } {
    return {
      isNeedAuth: () => true,
      getMethod: () => 'GET',
      getEndpoint: () => '/api/client/services',
      getQueryParams: () => this.buildPagination(),
      getBody: () => null,
      getHeaders: () => ({}),
      getTimeout: () => 30000
    };
  }

  /**
   * Build pagination parameters
   * 
   * @returns {Object} Pagination parameters
   */
  buildPagination(): { page: number; countPerPage: number } {
    return {
      page: this.page,
      countPerPage: this.countPerPage
    };
  }

  /**
   * Get the page number
   * 
   * @returns {number} The page number
   */
  getPage(): number {
    return this.page;
  }

  /**
   * Set the page number
   * 
   * @param {number} page - The page number
   * @returns {SamedayGetServicesRequest} This instance for method chaining
   */
  setPage(page: number): this {
    this.page = page;
    return this;
  }

  /**
   * Get the count per page
   * 
   * @returns {number} The count per page
   */
  getCountPerPage(): number {
    return this.countPerPage;
  }

  /**
   * Set the count per page
   * 
   * @param {number} countPerPage - The count per page
   * @returns {SamedayGetServicesRequest} This instance for method chaining
   */
  setCountPerPage(countPerPage: number): this {
    this.countPerPage = countPerPage;
    return this;
  }
}

interface RawResponse {
  getBody: () => string;
  getStatusCode: () => number;
  getHeaders: () => Record<string, string>;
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
    try {
      const body = JSON.parse(this.rawResponse.getBody());
      this.services = body.data || [];
      this.meta = body.meta || {};
    } catch (error) {
      console.error('Error parsing response:', error);
      this.services = [];
      this.meta = {};
    }
  }

  getServices(): any[] {
    return this.services;
  }

  getMeta(): any {
    return this.meta;
  }
}
