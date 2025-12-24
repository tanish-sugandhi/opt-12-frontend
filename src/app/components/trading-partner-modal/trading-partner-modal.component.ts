import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NotificationConfigService } from '../../services/notification-config.service';
import { EmailAddress } from '../../models/email-address.model';
import { NotificationType } from '../../models/notification-type.model';
import { TradingPartner, PartnerSelectRequest } from '../../models/trading-partner.model';
import { NotificationResponse } from '../../models/notification-config.model';

@Component({
  selector: 'app-trading-partner-modal',
  templateUrl: './trading-partner-modal.component.html',
  styleUrls: ['./trading-partner-modal.component.css']
})
export class TradingPartnerModalComponent implements OnInit, OnDestroy {
  @Input() email!: EmailAddress;
  @Input() notificationType!: NotificationType;
  @Output() close = new EventEmitter<void>();
  @Output() configChanged = new EventEmitter<void>();

  private destroy$ = new Subject<void>();
  
  tradingPartners: TradingPartner[] = [];
  selectedPartners: Set<number> = new Set();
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
   * Load active trading partners
   * AC3.1: User can view all active trading partners
   * AC3.4: Trading partners are sorted alphabetically
   * AC3.5: Only active trading partners are displayed
   * AC3.6: Partner selection is limited to current portal context
   */
  loadTradingPartners(): void {
    this.loading = true;
    this.errorMessage = null;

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
   * Load current partner selections
   */
  private loadCurrentSelections(): void {
    // TODO: Load from email's notification configs
    // For now, initialize empty
    this.selectedPartners.clear();
    this.updateSelectAllState();
  }

  /**
   * Toggle partner selection
   * AC3.2: User can select/deselect individual trading partners
   * AC2.6: Configuration changes are saved immediately
   */
  togglePartner(partnerId: number): void {
    const isSelected = this.selectedPartners.has(partnerId);
    const checked = isSelected ? 0 : 1;

    this.loading = true;
    this.errorMessage = null;

    const request: PartnerSelectRequest = {
      emailId: this.email.emailAddressId,
      typeId: this.notificationType.notificationTypeId,
      checked: checked
    };

    this.notificationService.selectTradingPartner(partnerId, request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (checked === 1) {
            this.selectedPartners.add(partnerId);
          } else {
            this.selectedPartners.delete(partnerId);
          }
          this.updateSelectAllState();
          this.loading = false;
          this.successMessage = 'Configuration updated';
          setTimeout(() => this.successMessage = null, 2000);
          this.configChanged.emit();
        },
        error: (error) => {
          this.errorMessage = error.message || 'Failed to update partner selection';
          this.loading = false;
        }
      });
  }

  /**
   * Toggle select all partners
   * AC3.3: User can enable/disable all trading partners at once
   */
  toggleSelectAll(): void {
    if (this.selectAllChecked) {
      // Deselect all
      this.tradingPartners.forEach(partner => {
        if (this.selectedPartners.has(partner.memberCompanyTo)) {
          this.togglePartner(partner.memberCompanyTo);
        }
      });
    } else {
      // Select all
      this.tradingPartners.forEach(partner => {
        if (!this.selectedPartners.has(partner.memberCompanyTo)) {
          this.togglePartner(partner.memberCompanyTo);
        }
      });
    }
  }

  /**
   * Update select all checkbox state
   */
  private updateSelectAllState(): void {
    this.selectAllChecked = this.tradingPartners.length > 0 && 
      this.tradingPartners.every(p => this.selectedPartners.has(p.memberCompanyTo));
  }

  /**
   * Check if partner is selected
   */
  isPartnerSelected(partnerId: number): boolean {
    return this.selectedPartners.has(partnerId);
  }

  /**
   * Close modal
   * AC5.5: All modals can be closed and return to previous state
   */
  onClose(): void {
    this.close.emit();
  }
}

