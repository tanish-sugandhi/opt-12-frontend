import { NotificationConfigDetail } from './notification-config.model';

export interface EmailAddress {
  emailAddressId: number;
  emailAddress: string;
  memberCompanyId: number;
  enabled: number;
  hidden: number;
  dateUpdated?: string;
  memberId?: number;
}

export interface EmailAddressRequest {
  emailAddress: string;
  memberCompanyId?: number;
  companyName?: string;
  enabled?: number;
  hidden?: number;
  memberId?: number;
}

export interface EmailAddressWithConfigs extends EmailAddress {
  notificationConfigs?: NotificationConfigDetail[];
}

export interface DeleteConfirmationResponse {
  emailAddressId: number;
  emailAddress: string;
  companyName: string;
  notificationConfigCount: number;
  message: string;
  confirmed: boolean;
}

