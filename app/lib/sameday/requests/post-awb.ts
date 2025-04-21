export interface AwbRecipient {
  city: string;
  county: string;
  address: string;
  name: string;
  phone: string;
  email?: string;
  postalCode?: string;
}

export interface AwbParcel {
  weight: number;
  length?: number;
  height?: number;
  width?: number;
  description?: string;
}

export class SamedayPostAwbRequest {
  private pickupPointId: number;
  private contactPerson: string;
  private packageType: number;
  private packageNumber: number;
  private service: string;
  private awbPayment: number;
  private cashOnDelivery: number;
  private cashOnDeliveryReturns: number;
  private recipient: AwbRecipient;
  private parcels: AwbParcel[];

  constructor(
    pickupPointId: number,
    contactPerson: string,
    packageType: number,
    packageNumber: number,
    service: string,
    awbPayment: number,
    recipient: AwbRecipient,
    parcels: AwbParcel[],
    cashOnDelivery: number = 0,
    cashOnDeliveryReturns: number = 0
  ) {
    this.pickupPointId = pickupPointId;
    this.contactPerson = contactPerson;
    this.packageType = packageType;
    this.packageNumber = packageNumber;
    this.service = service;
    this.awbPayment = awbPayment;
    this.cashOnDelivery = cashOnDelivery;
    this.cashOnDeliveryReturns = cashOnDeliveryReturns;
    this.recipient = recipient;
    this.parcels = parcels;
  }

  buildRequest(): any {
    return {
      isNeedAuth: () => true,
      getMethod: () => 'POST',
      getEndpoint: () => '/api/client/awb',
      getQueryParams: () => ({}),
      getBody: () => ({
        getBody: () => JSON.stringify({
          pickupPointId: this.pickupPointId,
          contactPerson: this.contactPerson,
          packageType: this.packageType,
          packageNumber: this.packageNumber,
          service: this.service,
          awbPayment: this.awbPayment,
          cashOnDelivery: this.cashOnDelivery,
          cashOnDeliveryReturns: this.cashOnDeliveryReturns,
          recipient: this.recipient,
          parcels: this.parcels
        })
      }),
      getHeaders: () => ({
        'Content-Type': 'application/json'
      }),
      getTimeout: () => 30000
    };
  }
}

export class SamedayPostAwbResponse {
  private request: SamedayPostAwbRequest;
  private rawResponse: Response;
  private awbNumber: string = '';
  private awbPdf: string = '';

  constructor(request: SamedayPostAwbRequest, rawResponse: Response) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private async parseResponse(): Promise<void> {
    try {
      const body = JSON.parse(await this.rawResponse.text());
      this.awbNumber = body.awbNumber;
      this.awbPdf = body.awbPdf;
    } catch (error) {
      console.error('Error parsing AWB response:', error);
    }
  }

  getAwbNumber(): string {
    return this.awbNumber;
  }

  getAwbPdf(): string {
    return this.awbPdf;
  }
} 