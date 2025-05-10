export interface ParcelDimensionsObject {
  weight: number;
  width: number;
  length: number;
  height: number;
}

export enum AwbPaymentType {
  CLIENT
  // RECIPENT | THIRD_PARTY -- currently not supported on the Sameday API
};

export enum PackageType {
  PARCEL,
  ENVELOPE,
  LARGE,
}

export interface CompanyEntityObject {
  name: string;
  cui: string;
  onrcNumber: string;
  iban: string;
  bank: string;
}

export interface EntityObject {
  city: string | number;
  county: string | number;
  address: string;
  name: string;
  phone: string;
  company?: CompanyEntityObject | null;
  postalCode?: string | null;
}
export interface AwbRecipientEntityObject extends EntityObject {
  email: string;
}

export type CodCollectorType = 'CLIENT'; // 'THIRD_PARTY' -- currently not supported on the Sameday API
export interface ThirdPartyPickupEntityObject extends EntityObject {
  // exactly as defined in the Sameday API
  // https://github.com/sameday-courier/php-sdk/blob/master/src/Sameday/Objects/PostAwb/Request/EntityObject.php
}
export type DeliveryInterval = {
  startHour: number;
  endHour: number;
}
export class SamedayPostAwbRequest {
  private pickupPointId: number;
  private contactPersonId: number | null;
  private packageType: PackageType;
  private parcelsDimensions: ParcelDimensionsObject[];
  private serviceId: number;
  private awbPayment: AwbPaymentType;
  private awbRecipient: AwbRecipientEntityObject;
  private insuredValue: number;
  private cashOnDeliveryAmount: number;
  private cashOnDeliveryCollector: CodCollectorType | null;
  private thirdPartyPickup: ThirdPartyPickupEntityObject | null;
  private serviceTaxIds: number[];
  private deliveryIntervalServiceType: DeliveryInterval[] | null;
  private reference: string | null;
  private observation: string | null;
  private priceObservation: string | null;
  private clientObservation: string | null;
  private lockerFirstMile: number | null;
  private lockerLastMile: number | null;
  private oohFirstMile: number | null;
  private oohLastMile: number | null;
  private currency: string | null;

  constructor(
    pickupPointId: number,
    contactPersonId: number | null,
    packageType: PackageType,
    parcelsDimensions: ParcelDimensionsObject[],
    serviceId: number,
    awbPayment: AwbPaymentType,
    awbRecipient: AwbRecipientEntityObject,
    insuredValue: number,
    cashOnDeliveryAmount: number,
    cashOnDeliveryCollector: CodCollectorType | null,
    thirdPartyPickup: ThirdPartyPickupEntityObject | null,
    serviceTaxIds: number[],
    deliveryIntervalServiceType: DeliveryInterval[] | null,
    reference: string | null,
    observation: string | null,
    priceObservation: string | null,
    clientObservation: string | null,
    lockerFirstMile: number | null,
    lockerLastMile: number | null,
    oohFirstMile: number | null,
    oohLastMile: number | null,
    currency: string | null,

  ) {
    this.pickupPointId = pickupPointId;
    this.contactPersonId = contactPersonId;
    this.packageType = packageType;
    this.parcelsDimensions = parcelsDimensions;
    this.serviceId = serviceId;
    this.awbPayment = awbPayment;
    this.awbRecipient = awbRecipient;
    this.insuredValue = insuredValue;
    this.cashOnDeliveryAmount = cashOnDeliveryAmount;
    this.cashOnDeliveryCollector = cashOnDeliveryCollector;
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
          parcelsDimensions: this.parcelsDimensions,
          serviceId: this.serviceId,
          awbPayment: this.awbPayment,
          awbRecipient: this.awbRecipient,
          insuredValue: this.insuredValue,
          cashOnDeliveryAmount: this.cashOnDeliveryAmount,
          cashOnDeliveryCollector: this.cashOnDeliveryCollector,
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

// TODO: see what exactly what the Sameday API returns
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