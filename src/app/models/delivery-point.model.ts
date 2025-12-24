export interface DeliveryPoint {
  memberCompanyLocationId: number;
  memberCompanyId: number;
  memberCompanyLocationTypeName: string;
  locationName?: string;
  active?: number;
}

export interface LocationSelectRequest {
  emailId: number;
  typeId: number;
  checked: number;
}

