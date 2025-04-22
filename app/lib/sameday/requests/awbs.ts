/**
 * Request to get AWBs list.
 */
export class SamedayGetAwbsRequest {
  private page: number;
  private countPerPage: number;

  /**
   * SamedayGetAwbsRequest constructor.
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
      getEndpoint: () => '/api/client/awbs',
      getQueryParams: () => this.buildPagination(),
      getBody: () => null,
      getHeaders: () => ({}),
      getTimeout: () => 30000,
    };
  }

  /**
   * Build pagination parameters
   *
   * @returns {Object} Pagination parameters
   */
  private buildPagination(): Record<string, number> {
    return {
      page: this.page,
      countPerPage: this.countPerPage,
    };
  }
}

/**
 * Response for AWBs
 */
export class SamedayGetAwbsResponse {
  private request: SamedayGetAwbsRequest;
  private rawResponse: any;
  private awbs: any[] = [];
  private meta: any = {};

  constructor(request: SamedayGetAwbsRequest, rawResponse: any) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private parseResponse(): void {
    try {
      const body = JSON.parse(this.rawResponse.getBody());
      this.awbs = body.data || [];
      this.meta = body.meta || {};
    } catch (error) {
      console.error('Error parsing AWBs response:', error);
      this.awbs = [];
      this.meta = {};
    }
  }

  getAwbs(): any[] {
    return this.awbs;
  }

  getMeta(): any {
    return this.meta;
  }
}
