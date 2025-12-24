import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationConfigService } from '../../services/notification-config.service';
import { EmailAddress } from '../../models/email-address.model';
import { NotificationType } from '../../models/notification-type.model';
import { NotificationResponse } from '../../models/notification-config.model';

@Component({
  selector: 'app-notification-filter-modal',
  templateUrl: './notification-filter-modal.component.html',
  styleUrls: ['./notification-filter-modal.component.css']
})
export class NotificationFilterModalComponent implements OnInit {
  @Input() email!: EmailAddress;
  @Input() notificationType!: NotificationType;
  @Output() close = new EventEmitter<void>();
  @Output() configChanged = new EventEmitter<void>();

  private destroy$ = new Subject<void>();
  
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  // Configuration state
  isGeneralEnabled = false;
  allPartnersEnabled = false;
  allWarehousesEnabled = false;
  allPartnersAndWarehousesEnabled = false;

  constructor(private notificationService: NotificationConfigService) {}

  ngOnInit(): void {
    this.loadCurrentConfiguration();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load current notification configuration
   */
  private loadCurrentConfiguration(): void {
    // TODO: Load from email's notification configs
    // For now, initialize as unchecked
    this.isGeneralEnabled = false;
    this.allPartnersEnabled = false;
    this.allWarehousesEnabled = false;
    this.allPartnersAndWarehousesEnabled = false;
  }

  /**
   * Toggle general notification
   * AC2.2: User can enable/disable individual notification types
   * AC2.6: Configuration changes are saved immediately
   */
  toggleGeneralNotification(): void {
    const checked = this.isGeneralEnabled ? 0 : 1;
    this.isGeneralEnabled = !this.isGeneralEnabled;
    
    this.loading = true;
    this.errorMessage = null;

    this.notificationService.configureGeneralNotification({
      emailId: this.email.emailAddressId,
      typeId: this.notificationType.notificationTypeId,
      checked: checked
    })
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        this.handleSuccess(response);
      },
      error: (error) => {
        this.handleError(error);
        // Revert toggle on error
        this.isGeneralEnabled = !this.isGeneralEnabled;
      }
    });
  }

  /**
   * Toggle all partners notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   * AC2.7: User receives confirmation for bulk operations
   */
  toggleAllPartners(): void {
    // Get confirmation first
    this.notificationService.getBulkOperationConfirmation(
      this.email.emailAddressId,
      this.notificationType.notificationTypeId,
      'ALL_PARTNERS'
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (confirmation) => {
        if (confirm(confirmation.message)) {
          const checked = this.allPartnersEnabled ? 0 : 1;
          this.allPartnersEnabled = !this.allPartnersEnabled;
          
          this.loading = true;
          this.errorMessage = null;

          this.notificationService.configureAllPartnersNotification({
            emailId: this.email.emailAddressId,
            typeId: this.notificationType.notificationTypeId,
            checked: checked
          })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (response) => {
              this.handleSuccess(response, confirmation);
            },
            error: (error) => {
              this.handleError(error);
              this.allPartnersEnabled = !this.allPartnersEnabled;
            }
          });
        }
      },
      error: (error) => {
        this.handleError(error);
      }
    });
  }

  /**
   * Toggle all warehouses notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   */
  toggleAllWarehouses(partnerId: number): void {
    // Get confirmation first
    this.notificationService.getBulkOperationConfirmation(
      this.email.emailAddressId,
      this.notificationType.notificationTypeId,
      'ALL_WAREHOUSES',
      partnerId
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (confirmation) => {
        if (confirm(confirmation.message)) {
          const checked = this.allWarehousesEnabled ? 0 : 1;
          this.allWarehousesEnabled = !this.allWarehousesEnabled;
          
          this.loading = true;
          this.errorMessage = null;

          this.notificationService.configureAllWarehousesNotification({
            emailId: this.email.emailAddressId,
            typeId: this.notificationType.notificationTypeId,
            checked: checked,
            partnerId: partnerId
          })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (response) => {
              this.handleSuccess(response, confirmation);
            },
            error: (error) => {
              this.handleError(error);
              this.allWarehousesEnabled = !this.allWarehousesEnabled;
            }
          });
        }
      },
      error: (error) => {
        this.handleError(error);
      }
    });
  }

  /**
   * Toggle all partners and warehouses notification
   * AC2.5: User can perform bulk operations (enable/disable all partners/locations)
   */
  toggleAllPartnersAndWarehouses(): void {
    // Get confirmation first
    this.notificationService.getBulkOperationConfirmation(
      this.email.emailAddressId,
      this.notificationType.notificationTypeId,
      'ALL_PARTNERS_WAREHOUSES'
    )
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (confirmation) => {
        if (confirm(confirmation.message)) {
          const checked = this.allPartnersAndWarehousesEnabled ? 0 : 1;
          this.allPartnersAndWarehousesEnabled = !this.allPartnersAndWarehousesEnabled;
          
          this.loading = true;
          this.errorMessage = null;

          this.notificationService.configureAllPartnersAndWarehousesNotification({
            emailId: this.email.emailAddressId,
            typeId: this.notificationType.notificationTypeId,
            checked: checked
          })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (response) => {
              this.handleSuccess(response, confirmation);
            },
            error: (error) => {
              this.handleError(error);
              this.allPartnersAndWarehousesEnabled = !this.allPartnersAndWarehousesEnabled;
            }
          });
        }
      },
      error: (error) => {
        this.handleError(error);
      }
    });
  }

  /**
   * Handle successful response
   */
  private handleSuccess(response: NotificationResponse, confirmation?: any): void {
    this.loading = false;
    
    if (response.confirmation) {
      const message = confirmation?.message || 
        `Operation completed. Affected: ${response.confirmation.affectedPartners || 0} partners, ${response.confirmation.affectedLocations || 0} locations.`;
      this.successMessage = message;
    } else {
      this.successMessage = 'Configuration updated successfully';
    }
    
    setTimeout(() => {
      this.successMessage = null;
      this.configChanged.emit();
    }, 2000);
  }

  /**
   * Handle error
   */
  private handleError(error: any): void {
    this.loading = false;
    this.errorMessage = error.message || 'Failed to update configuration';
    setTimeout(() => this.errorMessage = null, 5000);
  }

  /**
   * Close modal
   * AC5.5: All modals can be closed and return to previous state
   */
  onClose(): void {
    this.close.emit();
  }
}

