/**
 * Request to get services list.
 */
class SamedayGetServicesRequest {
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
  buildRequest() {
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
  buildPagination() {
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
  getPage() {
    return this.page;
  }

  /**
   * Set the page number
   * 
   * @param {number} page - The page number
   * @returns {SamedayGetServicesRequest} This instance for method chaining
   */
  setPage(page) {
    this.page = page;
    return this;
  }

  /**
   * Get the count per page
   * 
   * @returns {number} The count per page
   */
  getCountPerPage() {
    return this.countPerPage;
  }

  /**
   * Set the count per page
   * 
   * @param {number} countPerPage - The count per page
   * @returns {SamedayGetServicesRequest} This instance for method chaining
   */
  setCountPerPage(countPerPage) {
    this.countPerPage = countPerPage;
    return this;
  }
}

export { SamedayGetServicesRequest };