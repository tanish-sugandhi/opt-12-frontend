import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationConfigService } from '../../services/notification-config.service';
import { EmailAddress } from '../../models/email-address.model';
import { NotificationType } from '../../models/notification-type.model';
import { DeliveryPoint, LocationSelectRequest } from '../../models/delivery-point.model';
import { TradingPartner } from '../../models/trading-partner.model';
import { NotificationResponse } from '../../models/notification-config.model';

@Component({
  selector: 'app-delivery-point-modal',
  templateUrl: './delivery-point-modal.component.html',
  styleUrls: ['./delivery-point-modal.component.css']
})
export class DeliveryPointModalComponent implements OnInit, OnDestroy {
  @Input() email!: EmailAddress;
  @Input() notificationType!: NotificationType;
  @Output() close = new EventEmitter<void>();
  @Output() configChanged = new EventEmitter<void>();

  private destroy$ = new Subject<void>();
  
  tradingPartners: TradingPartner[] = [];
  selectedPartnerId: number | null = null;
  deliveryPoints: DeliveryPoint[] = [];
  selectedLocations: Set<number> = new Set();
  selectAllChecked = false;
  
  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  
  memberCompanyId: number = 1; // Should come from auth service
  currentPortal: string = 'PORTAL1'; // Should come from auth service

  constructor(private notificationService: NotificationConfigService) {}

  ngOnInit(): void {
    this.loadTradingPartners();
    this.loadCurrentSelections();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load trading partners for selection
   */
  loadTradingPartners(): void {
    this.loading = true;
    this.notificationService.getActiveTradingPartners(this.memberCompanyId, this.currentPortal)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (partners) => {
          this.tradingPartners = partners;
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to load trading partners';
          this.loading = false;
        }
      });
  }

  /**
   * Load delivery points for selected partner
   * AC4.1: User can view delivery locations for selected trading partners
   * AC4.4: Only specific location types are displayed
   * AC4.5: Delivery locations are sorted alphabetically
   * AC4.6: Inactive locations are excluded from the list
   */
  loadDeliveryPoints(partnerId: number): void {
    this.selectedPartnerId = partnerId;
    this.loading = true;
    this.errorMessage = null;

    this.notificationService.getActiveDeliveryPointsByPartner(partnerId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (points) => {
          this.deliveryPoints = points;
          this.loading = false;
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to load delivery points';
          this.loading = false;
        }
      });
  }

  /**
   * Load current location selections
   */
  private loadCurrentSelections(): void {
    // TODO: Load from email's notification configs
    this.selectedLocations.clear();
    this.updateSelectAllState();
  }

  /**
   * Toggle location selection
   * AC4.2: User can select/deselect individual delivery locations
   * AC2.6: Configuration changes are saved immediately
   */
  toggleLocation(locationId: number): void {
    if (!this.selectedPartnerId) {
      this.errorMessage = 'Please select a trading partner first';
      return;
    }

    const isSelected = this.selectedLocations.has(locationId);
    const checked = isSelected ? 0 : 1;

    this.loading = true;
    this.errorMessage = null;

    const request: LocationSelectRequest = {
      emailId: this.email.emailAddressId,
      typeId: this.notificationType.notificationTypeId,
      checked: checked
    };

    this.notificationService.selectDeliveryLocation(locationId, this.selectedPartnerId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (checked === 1) {
            this.selectedLocations.add(locationId);
          } else {
            this.selectedLocations.delete(locationId);
          }
          this.updateSelectAllState();
          this.loading = false;
          this.successMessage = 'Configuration updated';
          setTimeout(() => this.successMessage = null, 2000);
          this.configChanged.emit();
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to update location selection';
          this.loading = false;
        }
      });
  }

  /**
   * Toggle select all locations
   * AC4.3: User can enable/disable all delivery locations at once
   */
  toggleSelectAll(): void {
    if (!this.selectedPartnerId) {
      this.errorMessage = 'Please select a trading partner first';
      return;
    }

    if (this.selectAllChecked) {
      // Deselect all
      this.deliveryPoints.forEach(location => {
        if (this.selectedLocations.has(location.memberCompanyLocationId)) {
          this.toggleLocation(location.memberCompanyLocationId);
        }
      });
    } else {
      // Select all
      this.deliveryPoints.forEach(location => {
        if (!this.selectedLocations.has(location.memberCompanyLocationId)) {
          this.toggleLocation(location.memberCompanyLocationId);
        }
      });
    }
  }

  /**
   * Update select all checkbox state
   */
  private updateSelectAllState(): void {
    this.selectAllChecked = this.deliveryPoints.length > 0 && 
      this.deliveryPoints.every(l => this.selectedLocations.has(l.memberCompanyLocationId));
  }

  /**
   * Check if location is selected
   */
  isLocationSelected(locationId: number): boolean {
    return this.selectedLocations.has(locationId);
  }

  /**
   * Close modal
   * AC5.5: All modals can be closed and return to previous state
   */
  onClose(): void {
    this.close.emit();
  }
}

