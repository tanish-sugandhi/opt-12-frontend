import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationConfigService } from '../../services/notification-config.service';
import { EmailAddress, EmailAddressRequest } from '../../models/email-address.model';
import { CloneRequest, CloneResponse } from '../../models/clone.model';

@Component({
  selector: 'app-clone-contact-modal',
  templateUrl: './clone-contact-modal.component.html',
  styleUrls: ['./clone-contact-modal.component.css']
})
export class CloneContactModalComponent implements OnInit, OnDestroy {
  @Input() email!: EmailAddress;
  @Output() close = new EventEmitter<void>();
  @Output() cloned = new EventEmitter<void>();

  private destroy$ = new Subject<void>();
  
  cloneForm: FormGroup;
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  memberCompanyId: number = 1; // Should come from auth service

  constructor(
    private notificationService: NotificationConfigService,
    private fb: FormBuilder
  ) {
    this.cloneForm = this.fb.group({
      newEmailAddress: ['', [Validators.required, Validators.email]],
      enabled: [1]
    });
  }

  ngOnInit(): void {
    // Pre-fill with suggested email if needed
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Clone notification configurations
   * AC1.6: User can clone notification configurations from one email to another
   */
  cloneNotifications(): void {
    if (this.cloneForm.invalid) {
      this.markFormGroupTouched(this.cloneForm);
      return;
    }

    const newEmail = this.cloneForm.value.newEmailAddress;
    const enabled = this.cloneForm.value.enabled || 1;

    // Step 1: Create new email address
    this.loading = true;
    this.errorMessage = null;

    const emailRequest: EmailAddressRequest = {
      emailAddress: newEmail,
      memberCompanyId: this.memberCompanyId,
      enabled: enabled
    };

    this.notificationService.createEmailAddress(emailRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (newEmailAddress) => {
          // Step 2: Clone notification configs
          this.cloneConfigs(newEmailAddress.emailAddressId);
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to create new email address';
          this.loading = false;
        }
      });
  }

  /**
   * Clone notification configurations from old email to new email
   */
  private cloneConfigs(newEmailId: number): void {
    // Get all notification types and clone each one
    this.notificationService.getAllNotificationTypes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (notificationTypes) => {
          // Clone each notification type configuration
          let completed = 0;
          const total = notificationTypes.length;

          if (total === 0) {
            this.handleCloneComplete();
            return;
          }

          notificationTypes.forEach(type => {
            const cloneRequest: CloneRequest = {
              oldId: this.email.emailAddressId,
              newId: newEmailId,
              typeId: type.notificationTypeId,
              checked: 1 // Clone all checked configs
            };

            this.notificationService.cloneNotificationConfig(cloneRequest)
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: () => {
                  completed++;
                  if (completed === total) {
                    this.handleCloneComplete();
                  }
                },
                error: (error) => {
                  console.error('Failed to clone config for type:', type.notificationTypeId, error);
                  completed++;
                  if (completed === total) {
                    this.handleCloneComplete();
                  }
                }
              });
          });
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to load notification types';
          this.loading = false;
        }
      });
  }

  /**
   * Handle clone completion
   */
  private handleCloneComplete(): void {
    this.loading = false;
    this.successMessage = 'Email address and notification configurations cloned successfully';
    setTimeout(() => {
      this.cloned.emit();
      this.close.emit();
    }, 2000);
  }

  /**
   * Handle Enter key press
   * AC5.7: Keyboard shortcuts work (Enter key in clone modal)
   */
  onEnterKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.cloneForm.valid) {
      this.cloneNotifications();
    }
  }

  /**
   * Close modal
   * AC5.5: All modals can be closed and return to previous state
   */
  onClose(): void {
    this.close.emit();
  }

  /**
   * Mark all form fields as touched
   */
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
}

