export interface NotificationConfig {
  notificationConfigId?: number;
  emailAddressId: number;
  notificationTypeId: number;
  partnerId?: number | null;
  locationId?: number | null;
  checked?: number;
}

export interface NotificationConfigDetail {
  notificationConfigId: number;
  emailAddressId: number;
  notificationTypeId: number;
  notificationType?: string;
  notificationGroup?: string;
  partnerId?: number | null;
  partnerName?: string;
  locationId?: number | null;
  locationTypeName?: string;
  checked?: number;
}

export interface NotificationGeneralRequest {
  emailId: number;
  typeId: number;
  checked: number;
}

export interface NotificationPartnerRequest {
  emailId: number;
  typeId: number;
  checked: number;
  partnerId: number;
}

export interface NotificationPartnerLocationRequest {
  emailId: number;
  typeId: number;
  checked: number;
  partnerId: number;
  locationId: number;
}

export interface NotificationAllPartnersRequest {
  emailId: number;
  typeId: number;
  checked: number;
}

export interface NotificationAllWarehousesRequest {
  emailId: number;
  typeId: number;
  checked: number;
  partnerId: number;
}

export interface NotificationAllPartnersAndWarehousesRequest {
  emailId: number;
  typeId: number;
  checked: number;
}

export interface NotificationResponse {
  data?: string;
  errors?: {
    error?: {
      errorMessage?: string;
    };
  };
  confirmation?: {
    affectedPartners?: number;
    affectedLocations?: number;
    message?: string;
  };
}

export interface BulkOperationConfirmationResponse {
  emailAddressId: number;
  emailAddress: string;
  notificationTypeId: number;
  notificationTypeName: string;
  operationType: string;
  estimatedAffectedPartners?: number;
  estimatedAffectedLocations?: number;
  message: string;
  confirmed: boolean;
}

