export interface NotificationType {
  notificationTypeId: number;
  notificationType: string;
  notificationGroup: string;
  showTp: number;
  showRwh: number;
}

export interface NotificationTypeRequest {
  notificationType: string;
  notificationGroup: string;
  showTp?: number;
  showRwh?: number;
}

