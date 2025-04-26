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

export interface ThirdPartyPickup {
  city: string;
  county: string;
  address: string;
  name: string;
  phone: string;
  company?: {
    name: string;
    cui: string;
    onrc: string;
    iban: string;
    bank: string;
  };
}

export class SamedayPostAwbRequest {
  private pickupPointId: number;
  private contactPersonId: number;
  private packageType: string;
  private packageNumber: number;
  private serviceId: number;
  private awbPayment: string;
  private recipient: AwbRecipient;
  private parcels: AwbParcel[];
  private insuredValue?: number;
  private cashOnDeliveryAmount?: number;
  private codCollectorType?: string;
  private thirdPartyPickup?: ThirdPartyPickup;
  private serviceTaxIds?: number[];
  private deliveryIntervalServiceType?: number;
  private reference?: string;
  private observation?: string;
  private priceObservation?: string;
  private clientObservation?: string;
  private lockerFirstMile?: number;
  private lockerLastMile?: number;
  private oohFirstMile?: number;
  private oohLastMile?: number;
  private currency?: string;

  constructor(
    pickupPointId: number,
    contactPersonId: number,
    packageType: string,
    packageNumber: number,
    serviceId: number,
    awbPayment: string,
    recipient: AwbRecipient,
    parcels: AwbParcel[],
    insuredValue?: number,
    cashOnDeliveryAmount?: number,
    codCollectorType?: string,
    thirdPartyPickup?: ThirdPartyPickup,
    serviceTaxIds?: number[],
    deliveryIntervalServiceType?: number,
    reference?: string,
    observation?: string,
    priceObservation?: string,
    clientObservation?: string,
    lockerFirstMile?: number,
    lockerLastMile?: number,
    oohFirstMile?: number,
    oohLastMile?: number,
    currency?: string
  ) {
    this.pickupPointId = pickupPointId;
    this.contactPersonId = contactPersonId;
    this.packageType = packageType;
    this.packageNumber = packageNumber;
    this.serviceId = serviceId;
    this.awbPayment = awbPayment;
    this.recipient = recipient;
    this.parcels = parcels;
    this.insuredValue = insuredValue;
    this.cashOnDeliveryAmount = cashOnDeliveryAmount;
    this.codCollectorType = codCollectorType;
    this.thirdPartyPickup = thirdPartyPickup;
    this.serviceTaxIds = serviceTaxIds;
    this.deliveryIntervalServiceType = deliveryIntervalServiceType;
    this.reference = reference;
    this.observation = observation;
    this.priceObservation = priceObservation;
    this.clientObservation = clientObservation;
    this.lockerFirstMile = lockerFirstMile;
    this.lockerLastMile = lockerLastMile;
    this.oohFirstMile = oohFirstMile;
    this.oohLastMile = oohLastMile;
    this.currency = currency;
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
          contactPersonId: this.contactPersonId,
          packageType: this.packageType,
          packageNumber: this.packageNumber,
          serviceId: this.serviceId,
          awbPayment: this.awbPayment,
          recipient: this.recipient,
          parcels: this.parcels,
          insuredValue: this.insuredValue,
          cashOnDeliveryAmount: this.cashOnDeliveryAmount,
          codCollectorType: this.codCollectorType,
          thirdPartyPickup: this.thirdPartyPickup,
          serviceTaxIds: this.serviceTaxIds,
          deliveryIntervalServiceType: this.deliveryIntervalServiceType,
          reference: this.reference,
          observation: this.observation,
          priceObservation: this.priceObservation,
          clientObservation: this.clientObservation,
          lockerFirstMile: this.lockerFirstMile,
          lockerLastMile: this.lockerLastMile,
          oohFirstMile: this.oohFirstMile,
          oohLastMile: this.oohLastMile,
          currency: this.currency,
        }),
      }),
      getHeaders: () => ({
        'Content-Type': 'application/json',
      }),
      getTimeout: () => 30000,
    };
  }
}
export class SamedayPostAwbResponse {
  private request: SamedayPostAwbRequest;
  private rawResponse: Response;
  private awbNumber: string = '';
  private awbCost: number = 0;
  private parcels: { position: number; awbNumber: string }[] = [];
  private pdfLink: string = '';
  private status: string = '';

  constructor(request: SamedayPostAwbRequest, rawResponse: Response) {
    this.request = request;
    this.rawResponse = rawResponse;
    this.parseResponse();
  }

  private async parseResponse(): Promise<void> {
    try {
      const body = JSON.parse(await this.rawResponse.text());

      this.awbNumber = body.awbNumber || '';
      this.awbCost = body.awbCost || 0;
      this.parcels = (body.parcels || []).map((parcel: any) => ({
        position: parcel.position,
        awbNumber: parcel.awbNumber,
      }));
      this.pdfLink = body.pdfLink || '';
      this.status = body.status || '';
    } catch (error) {
      console.error('Error parsing AWB response:', error);
    }
  }

  getAwbNumber(): string {
    return this.awbNumber;
  }

  getCost(): number {
    return this.awbCost;
  }

  getParcels(): { position: number; awbNumber: string }[] {
    return this.parcels;
  }

  getPdfLink(): string {
    return this.pdfLink;
  }

  getStatus(): string {
    return this.status;
  }
}