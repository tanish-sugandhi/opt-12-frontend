import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { AppComponent } from './app.component';
import { NotificationConfigComponent } from './components/notification-config/notification-config.component';
import { NotificationFilterModalComponent } from './components/notification-filter-modal/notification-filter-modal.component';
import { TradingPartnerModalComponent } from './components/trading-partner-modal/trading-partner-modal.component';
import { DeliveryPointModalComponent } from './components/delivery-point-modal/delivery-point-modal.component';
import { CloneContactModalComponent } from './components/clone-contact-modal/clone-contact-modal.component';
import { AddEmailModalComponent } from './components/add-email-modal/add-email-modal.component';
import { EditEmailModalComponent } from './components/edit-email-modal/edit-email-modal.component';
import { DeleteConfirmModalComponent } from './components/delete-confirm-modal/delete-confirm-modal.component';

import { NotificationConfigService } from './services/notification-config.service';

@NgModule({
  declarations: [
    AppComponent,
    NotificationConfigComponent,
    NotificationFilterModalComponent,
    TradingPartnerModalComponent,
    DeliveryPointModalComponent,
    CloneContactModalComponent,
    AddEmailModalComponent,
    EditEmailModalComponent,
    DeleteConfirmModalComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    CommonModule
  ],
  providers: [
    NotificationConfigService
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }

