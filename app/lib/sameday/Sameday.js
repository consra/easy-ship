/**
 * Class that encapsulates endpoints available in sameday api.
 */
class Sameday {
  /**
   * Sameday constructor.
   *
   * @param {Object} client - SamedayClient instance
   */
  constructor(client) {
    this.client = client;
  }

  /**
   * @returns {Object} - SamedayClient instance
   */
  getClient() {
    return this.client;
  }

  /**
   * Get available services
   * 
   * @param {Object} request - SamedayGetServicesRequest instance
   * @returns {Promise<Object>} - SamedayGetServicesResponse instance
   */
  async getServices(request) {
    const rawResponse = await this.client.sendRequest(request.buildRequest());
    return new SamedayGetServicesResponse(request, rawResponse);
  }
}

export {
  Sameday
};
