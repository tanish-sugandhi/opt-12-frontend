export interface TradingPartner {
  memberCompanyTo: number;
  companyName: string;
  portalChar?: string;
  active?: number;
}

export interface PartnerSelectRequest {
  emailId: number;
  typeId: number;
  checked: number;
}

