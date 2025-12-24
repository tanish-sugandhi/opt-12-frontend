import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
  EmailAddress,
  EmailAddressRequest,
  EmailAddressWithConfigs,
  DeleteConfirmationResponse
} from '../models/email-address.model';
import {
  NotificationConfig,
  NotificationConfigDetail,
  NotificationGeneralRequest,
  NotificationPartnerRequest,
  NotificationPartnerLocationRequest,
  NotificationAllPartnersRequest,
  NotificationAllWarehousesRequest,
  NotificationAllPartnersAndWarehousesRequest,
  NotificationResponse,
  BulkOperationConfirmationResponse
} from '../models/notification-config.model';
import { NotificationType } from '../models/notification-type.model';
import { TradingPartner, PartnerSelectRequest } from '../models/trading-partner.model';
import { DeliveryPoint, LocationSelectRequest } from '../models/delivery-point.model';
import { CloneRequest, CloneResponse } from '../models/clone.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationConfigService {
  private apiUrl = environment.apiUrl || 'http://localhost:8080/api';
  private memberCompanyId: number | null = null;
  private currentPortal: string | null = null;

  constructor(private http: HttpClient) {
    // Load from localStorage or session if available
    this.memberCompanyId = this.getStoredMemberCompanyId();
    this.currentPortal = this.getStoredCurrentPortal();
  }

  /**
   * Set context for API calls
   */
  setContext(memberCompanyId: number, currentPortal: string): void {
    this.memberCompanyId = memberCompanyId;
    this.currentPortal = currentPortal;
    this.storeContext(memberCompanyId, currentPortal);
  }

  /**
   * Get HTTP headers with context
   */
  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (this.memberCompanyId) {
      headers = headers.set('X-Member-Company-Id', this.memberCompanyId.toString());
    }

    if (this.currentPortal) {
      headers = headers.set('X-Current-Portal', this.currentPortal);
    }

    return headers;
  }

  /**
   * Handle HTTP errors
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An unknown error occurred';
    
    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Server-side error
      if (error.error?.errors?.error?.errorMessage) {
        errorMessage = error.error.errors.error.errorMessage;
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
      }
    }
    
    console.error('API Error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  // ========== Email Address Management ==========

  /**
   * Get all email addresses for a company
   * AC1.1: User can view all email addresses configured for their company
   */
  getAllEmailAddresses(memberCompanyId: number): Observable<EmailAddress[]> {
    return this.http.get<EmailAddress[]>(
      `${this.apiUrl}/email-addresses/getAll?memberCompanyId=${memberCompanyId}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get email address by ID
   */
  getEmailAddressById(id: number): Observable<EmailAddress> {
    return this.http.get<EmailAddress>(
      `${this.apiUrl}/email-addresses/${id}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get email address with notification configs
   */
  getEmailAddressWithConfigs(id: number): Observable<EmailAddressWithConfigs> {
    return this.http.get<EmailAddressWithConfigs>(
      `${this.apiUrl}/email-addresses/${id}/configs`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Create new email address
   * AC1.2: User can add new email addresses with validation
   */
  createEmailAddress(request: EmailAddressRequest): Observable<EmailAddress> {
    return this.http.post<EmailAddress>(
      `${this.apiUrl}/email-addresses/create`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Update email address
   * AC1.3: User can edit existing email addresses
   */
  updateEmailAddress(id: number, request: EmailAddressRequest): Observable<EmailAddress> {
    return this.http.put<EmailAddress>(
      `${this.apiUrl}/email-addresses/update/${id}`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Toggle email address enabled status
   * AC1.4: User can enable/disable email addresses
   */
  toggleEmailAddressEnabled(id: number, enabled: number): Observable<EmailAddress> {
    return this.http.patch<EmailAddress>(
      `${this.apiUrl}/email-addresses/${id}/enabled?enabled=${enabled}`,
      {},
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get delete confirmation
   * AC1.5: User can remove email addresses (with confirmation)
   */
  getDeleteConfirmation(id: number): Observable<DeleteConfirmationResponse> {
    return this.http.get<DeleteConfirmationResponse>(
      `${this.apiUrl}/email-addresses/delete/${id}/confirm`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Delete email address (soft delete)
   * AC1.5: User can remove email addresses (with confirmation)
   */
  deleteEmailAddress(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/email-addresses/delete/${id}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Notification Type Management ==========

  /**
   * Get all notification types
   * AC2.1: User can view all available notification types grouped by category
   */
  getAllNotificationTypes(): Observable<NotificationType[]> {
    return this.http.get<NotificationType[]>(
      `${this.apiUrl}/notification-types/getAll`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get notification types grouped by category
   * AC2.1: User can view all available notification types grouped by category
   */
  getNotificationTypesByGroup(): Observable<{ [key: string]: NotificationType[] }> {
    return this.http.get<{ [key: string]: NotificationType[] }>(
      `${this.apiUrl}/notification-types/grouped`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Notification Configuration ==========

  /**
   * Configure general notification (no partner, no location)
   * AC2.2: User can enable/disable individual notification types
   */
  configureGeneralNotification(request: NotificationGeneralRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/general`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Configure partner-specific notification
   * AC2.3: User can configure trading partner filters for applicable notification types
   */
  configurePartnerNotification(request: NotificationPartnerRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/partner`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Configure partner-location notification
   * AC2.4: User can configure delivery location filters for applicable notification types
   */
  configurePartnerLocationNotification(request: NotificationPartnerLocationRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/partner-location`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Configure all partners notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   */
  configureAllPartnersNotification(request: NotificationAllPartnersRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/all-partners`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Configure all warehouses notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   */
  configureAllWarehousesNotification(request: NotificationAllWarehousesRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/all-warehouses`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Configure all partners and warehouses notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   */
  configureAllPartnersAndWarehousesNotification(
    request: NotificationAllPartnersAndWarehousesRequest
  ): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/notifications/config/all-partners-warehouses`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get bulk operation confirmation
   * AC2.7: User receives confirmation for bulk operations
   */
  getBulkOperationConfirmation(
    emailId: number,
    typeId: number,
    operationType: string,
    partnerId?: number
  ): Observable<BulkOperationConfirmationResponse> {
    let url = `${this.apiUrl}/notifications/config/bulk/confirm?emailId=${emailId}&typeId=${typeId}&operationType=${operationType}`;
    if (partnerId) {
      url += `&partnerId=${partnerId}`;
    }
    return this.http.get<BulkOperationConfirmationResponse>(
      url,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Trading Partner Management ==========

  /**
   * Get active trading partners
   * AC3.1: User can view all active trading partners
   * AC3.4: Trading partners are sorted alphabetically
   * AC3.5: Only active trading partners are displayed
   * AC3.6: Partner selection is limited to current portal context
   */
  getActiveTradingPartners(memberCompanyId: number, portalChar: string): Observable<TradingPartner[]> {
    return this.http.get<TradingPartner[]>(
      `${this.apiUrl}/trading-partners/active?memberCompanyId=${memberCompanyId}&portalChar=${portalChar}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Select/deselect trading partner
   * AC3.2: User can select/deselect individual trading partners
   */
  selectTradingPartner(partnerId: number, request: PartnerSelectRequest): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/trading-partners/${partnerId}/select`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Delivery Location Management ==========

  /**
   * Get active delivery points
   * AC4.1: User can view delivery locations for selected trading partners
   * AC4.4: Only specific location types are displayed
   * AC4.5: Delivery locations are sorted alphabetically
   * AC4.6: Inactive locations are excluded from the list
   */
  getActiveDeliveryPoints(memberCompanyId: number): Observable<DeliveryPoint[]> {
    return this.http.get<DeliveryPoint[]>(
      `${this.apiUrl}/delivery-points?memberCompanyId=${memberCompanyId}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Get active delivery points by partner
   * AC4.1: User can view delivery locations for selected trading partners
   */
  getActiveDeliveryPointsByPartner(partnerId: number): Observable<DeliveryPoint[]> {
    return this.http.get<DeliveryPoint[]>(
      `${this.apiUrl}/delivery-points/partner/${partnerId}`,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  /**
   * Select/deselect delivery location
   * AC4.2: User can select/deselect individual delivery locations
   */
  selectDeliveryLocation(
    locationId: number,
    partnerId: number,
    request: LocationSelectRequest
  ): Observable<NotificationResponse> {
    return this.http.post<NotificationResponse>(
      `${this.apiUrl}/delivery-points/${locationId}/select?partnerId=${partnerId}`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Clone Operations ==========

  /**
   * Clone notification configurations
   * AC1.6: User can clone notification configurations from one email to another
   */
  cloneNotificationConfig(request: CloneRequest): Observable<CloneResponse> {
    return this.http.post<CloneResponse>(
      `${this.apiUrl}/clone`,
      request,
      { headers: this.getHeaders() }
    ).pipe(catchError(this.handleError));
  }

  // ========== Helper Methods ==========

  private getStoredMemberCompanyId(): number | null {
    const stored = localStorage.getItem('memberCompanyId') || sessionStorage.getItem('memberCompanyId');
    return stored ? parseInt(stored, 10) : null;
  }

  private getStoredCurrentPortal(): string | null {
    return localStorage.getItem('currentPortal') || sessionStorage.getItem('currentPortal');
  }

  private storeContext(memberCompanyId: number, currentPortal: string): void {
    localStorage.setItem('memberCompanyId', memberCompanyId.toString());
    localStorage.setItem('currentPortal', currentPortal);
  }
}

