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

// TODO might be able to use this
// if not, then remove
export type CodCollectorType = 'CLIENT'; // 'THIRD_PARTY' -- currently not supported on the Sameday API
