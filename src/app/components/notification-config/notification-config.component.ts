import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationConfigService } from '../../services/notification-config.service';
import { EmailAddress, EmailAddressRequest } from '../../models/email-address.model';
import { NotificationType } from '../../models/notification-type.model';

@Component({
  selector: 'app-notification-config',
  templateUrl: './notification-config.component.html',
  styleUrls: ['./notification-config.component.css']
})
export class NotificationConfigComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  // Component state
  emailAddresses: EmailAddress[] = [];
  notificationTypes: NotificationType[] = [];
  notificationTypesByGroup: { [key: string]: NotificationType[] } = {};
  selectedEmailAddress: EmailAddress | null = null;
  selectedNotificationType: NotificationType | null = null;
  
  // Modal states
  showNotificationFilterModal = false;
  showPartnerModal = false;
  showLocationModal = false;
  showCloneModal = false;
  showAddEmailModal = false;
  showEditEmailModal = false;
  showDeleteConfirmModal = false;
  
  // Forms
  addEmailForm: FormGroup;
  editEmailForm: FormGroup;
  
  // Loading and error states
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  // Context
  memberCompanyId: number = 1; // Should come from auth service
  currentPortal: string = 'PORTAL1'; // Should come from auth service
  
  // Delete confirmation
  deleteConfirmation: any = null;
  emailToDelete: EmailAddress | null = null;

  constructor(
    private notificationService: NotificationConfigService,
    private fb: FormBuilder
  ) {
    this.addEmailForm = this.fb.group({
      emailAddress: ['', [Validators.required, Validators.email]],
      enabled: [1],
      memberId: [null]
    });
    
    this.editEmailForm = this.fb.group({
      emailAddress: ['', [Validators.required, Validators.email]],
      enabled: [1],
      memberId: [null]
    });
  }

  ngOnInit(): void {
    this.initializeContext();
    this.loadEmailAddresses();
    this.loadNotificationTypes();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Initialize context from auth service or storage
   */
  private initializeContext(): void {
    // TODO: Get from auth service
    this.notificationService.setContext(this.memberCompanyId, this.currentPortal);
  }

  /**
   * Load all email addresses
   * AC1.1: User can view all email addresses configured for their company
   */
  loadEmailAddresses(): void {
    this.loading = true;
    this.errorMessage = null;
    
    this.notificationService.getAllEmailAddresses(this.memberCompanyId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (emails) => {
          this.emailAddresses = emails.filter(e => e.hidden === 0);
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to load email addresses';
          this.loading = false;
        }
      });
  }

  /**
   * Load notification types grouped by category
   * AC2.1: User can view all available notification types grouped by category
   */
  loadNotificationTypes(): void {
    this.notificationService.getNotificationTypesByGroup()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (grouped) => {
          this.notificationTypesByGroup = grouped;
          // Flatten for easy access
          this.notificationTypes = Object.values(grouped).flat();
        },
        error: (error) => {
          console.error('Failed to load notification types:', error);
        }
      });
  }

  /**
   * Select an email address
   */
  selectEmailAddress(email: EmailAddress): void {
    this.selectedEmailAddress = email;
    this.loadEmailAddressConfigs(email.emailAddressId);
  }

  /**
   * Load notification configs for selected email
   */
  private loadEmailAddressConfigs(emailId: number): void {
    this.notificationService.getEmailAddressWithConfigs(emailId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (emailWithConfigs) => {
          if (this.selectedEmailAddress) {
            this.selectedEmailAddress = { ...this.selectedEmailAddress, ...emailWithConfigs };
          }
        },
        error: (error) => {
          console.error('Failed to load email configs:', error);
        }
      });
  }

  /**
   * Open notification filter modal
   * AC5.1: Notification filter modal opens when "Setup" button is clicked
   */
  openNotificationFilterModal(email: EmailAddress, notificationType: NotificationType): void {
    this.selectedEmailAddress = email;
    this.selectedNotificationType = notificationType;
    this.showNotificationFilterModal = true;
  }

  /**
   * Open partner selection modal
   * AC5.2: Partner selection modal opens when "Filter Partners" is clicked
   */
  openPartnerModal(email: EmailAddress, notificationType: NotificationType): void {
    this.selectedEmailAddress = email;
    this.selectedNotificationType = notificationType;
    this.showPartnerModal = true;
  }

  /**
   * Open delivery location modal
   * AC5.3: Delivery location modal opens when "Filter RWH" is clicked
   */
  openLocationModal(email: EmailAddress, notificationType: NotificationType, partnerId: number): void {
    this.selectedEmailAddress = email;
    this.selectedNotificationType = notificationType;
    this.showLocationModal = true;
  }

  /**
   * Open clone modal
   * AC5.4: Clone contact modal opens when "Clone" button is clicked
   */
  openCloneModal(email: EmailAddress): void {
    this.selectedEmailAddress = email;
    this.showCloneModal = true;
  }

  /**
   * Open add email modal
   */
  openAddEmailModal(): void {
    this.addEmailForm.reset({ enabled: 1 });
    this.showAddEmailModal = true;
  }

  /**
   * Open edit email modal
   * AC1.3: User can edit existing email addresses
   */
  openEditEmailModal(email: EmailAddress): void {
    this.selectedEmailAddress = email;
    this.editEmailForm.patchValue({
      emailAddress: email.emailAddress,
      enabled: email.enabled,
      memberId: email.memberId
    });
    this.showEditEmailModal = true;
  }

  /**
   * Create new email address
   * AC1.2: User can add new email addresses with validation
   * AC1.7: Email validation prevents invalid formats and characters
   * AC1.8: Duplicate email addresses are prevented within the same company
   */
  createEmailAddress(): void {
    if (this.addEmailForm.invalid) {
      this.markFormGroupTouched(this.addEmailForm);
      return;
    }

    const request: EmailAddressRequest = {
      ...this.addEmailForm.value,
      memberCompanyId: this.memberCompanyId
    };

    this.loading = true;
    this.errorMessage = null;

    this.notificationService.createEmailAddress(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (email) => {
          this.emailAddresses.push(email);
          this.showAddEmailModal = false;
          this.successMessage = 'Email address created successfully';
          this.loading = false;
          setTimeout(() => this.successMessage = null, 3000);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to create email address';
          this.loading = false;
        }
      });
  }

  /**
   * Update email address
   * AC1.3: User can edit existing email addresses
   */
  updateEmailAddress(): void {
    if (this.editEmailForm.invalid || !this.selectedEmailAddress) {
      this.markFormGroupTouched(this.editEmailForm);
      return;
    }

    const request: EmailAddressRequest = {
      ...this.editEmailForm.value,
      memberCompanyId: this.selectedEmailAddress.memberCompanyId
    };

    this.loading = true;
    this.errorMessage = null;

    this.notificationService.updateEmailAddress(this.selectedEmailAddress.emailAddressId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (email) => {
          const index = this.emailAddresses.findIndex(e => e.emailAddressId === email.emailAddressId);
          if (index !== -1) {
            this.emailAddresses[index] = email;
          }
          this.showEditEmailModal = false;
          this.successMessage = 'Email address updated successfully';
          this.loading = false;
          setTimeout(() => this.successMessage = null, 3000);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to update email address';
          this.loading = false;
        }
      });
  }

  /**
   * Toggle email address enabled status
   * AC1.4: User can enable/disable email addresses
   */
  toggleEmailEnabled(email: EmailAddress): void {
    const newEnabled = email.enabled === 1 ? 0 : 1;
    
    this.notificationService.toggleEmailAddressEnabled(email.emailAddressId, newEnabled)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          const index = this.emailAddresses.findIndex(e => e.emailAddressId === updated.emailAddressId);
          if (index !== -1) {
            this.emailAddresses[index] = updated;
          }
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to toggle email status';
        }
      });
  }

  /**
   * Request delete confirmation
   * AC1.5: User can remove email addresses (with confirmation)
   */
  requestDeleteConfirmation(email: EmailAddress): void {
    this.emailToDelete = email;
    this.loading = true;

    this.notificationService.getDeleteConfirmation(email.emailAddressId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (confirmation) => {
          this.deleteConfirmation = confirmation;
          this.showDeleteConfirmModal = true;
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to get delete confirmation';
          this.loading = false;
        }
      });
  }

  /**
   * Delete email address
   * AC1.5: User can remove email addresses (with confirmation)
   */
  deleteEmailAddress(): void {
    if (!this.emailToDelete) return;

    this.loading = true;
    this.errorMessage = null;

    this.notificationService.deleteEmailAddress(this.emailToDelete.emailAddressId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.emailAddresses = this.emailAddresses.filter(
            e => e.emailAddressId !== this.emailToDelete!.emailAddressId
          );
          this.showDeleteConfirmModal = false;
          this.emailToDelete = null;
          this.deleteConfirmation = null;
          this.successMessage = 'Email address deleted successfully';
          this.loading = false;
          setTimeout(() => this.successMessage = null, 3000);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to delete email address';
          this.loading = false;
        }
      });
  }

  /**
   * Close all modals
   * AC5.5: All modals can be closed and return to previous state
   */
  closeModals(): void {
    this.showNotificationFilterModal = false;
    this.showPartnerModal = false;
    this.showLocationModal = false;
    this.showCloneModal = false;
    this.showAddEmailModal = false;
    this.showEditEmailModal = false;
    this.showDeleteConfirmModal = false;
    this.deleteConfirmation = null;
    this.emailToDelete = null;
  }

  /**
   * Handle modal close events
   */
  onModalClosed(): void {
    this.closeModals();
    // Reload data if needed
    if (this.selectedEmailAddress) {
      this.loadEmailAddressConfigs(this.selectedEmailAddress.emailAddressId);
    }
  }

  /**
   * Handle notification configuration changes
   * AC2.6: Configuration changes are saved immediately
   */
  onNotificationConfigChanged(): void {
    if (this.selectedEmailAddress) {
      this.loadEmailAddressConfigs(this.selectedEmailAddress.emailAddressId);
    }
  }

  /**
   * Mark all form fields as touched for validation display
   */
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  /**
   * Check if notification type shows trading partners
   */
  showsTradingPartners(notificationType: NotificationType): boolean {
    return notificationType.showTp === 1;
  }

  /**
   * Check if notification type shows delivery locations
   */
  showsDeliveryLocations(notificationType: NotificationType): boolean {
    return notificationType.showRwh === 1;
  }

  /**
   * Get notification groups
   */
  getNotificationGroups(): string[] {
    return Object.keys(this.notificationTypesByGroup);
  }

  /**
   * Get notification types by group
   */
  getNotificationTypesByGroup(group: string): NotificationType[] {
    return this.notificationTypesByGroup[group] || [];
  }
}

