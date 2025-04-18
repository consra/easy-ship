/**
 * Request to get pickup points list.
 */
export class SamedayGetPickupPointsRequest {
  private page: number;
  private countPerPage: number;
  
  /**
   * SamedayGetPickupPointsRequest constructor.
   *
   * @param {number} page - The page number (default: 1)
   * @param {number} countPerPage - The number of items per page (default: 20)
   */
  constructor(page: number = 1, countPerPage: number = 20) {
    this.page = page;
    this.countPerPage = countPerPage;
  }

  /**
   * Build the request object
   * 
   * @returns {Object} The request object
   */
  buildRequest(): any {
    return {
      isNeedAuth: () => true,
      getMethod: () => 'GET',
      getEndpoint: () => '/api/client/pickup-points',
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
  buildPagination(): Record<string, number> {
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
   * @returns {SamedayGetPickupPointsRequest} This instance for method chaining
   */
  setPage(page: number): SamedayGetPickupPointsRequest {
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
   * @returns {SamedayGetPickupPointsRequest} This instance for method chaining
   */
  setCountPerPage(countPerPage: number): SamedayGetPickupPointsRequest {
    this.countPerPage = countPerPage;
    return this;
  }
}


/**
 * Response for pickup points
 */
export class SamedayGetPickupPointsResponse {
  private request: SamedayGetPickupPointsRequest;
  private rawResponse: any;
  private pickupPoints: any[] = [];
  private meta: any = {};
  
  constructor(request: SamedayGetPickupPointsRequest, rawResponse: any) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }
  
  private parseResponse(): void {
    try {
      if (typeof this.rawResponse.getBody === 'function') {
        const body = JSON.parse(this.rawResponse.getBody());
        this.pickupPoints = body.data || [];
        this.meta = body.meta || {};
      } 
      else if (this.rawResponse.text && typeof this.rawResponse.text === 'function') {
        console.log("Response object detected, but can't use await here");
        this.pickupPoints = [];
        this.meta = {};
      }
      else {
        console.error("Unexpected response format:", this.rawResponse);
        this.pickupPoints = [];
        this.meta = {};
      }
    } catch (error) {
      console.error('Error parsing response:', error);
      this.pickupPoints = [];
      this.meta = {};
    }
  }

  getPickupPoints(): any[] {
    return this.pickupPoints;
  }

  getMeta(): any {
    return this.meta;
  }
} 