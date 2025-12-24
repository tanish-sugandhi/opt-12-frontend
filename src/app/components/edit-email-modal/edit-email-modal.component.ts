import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { EmailAddress } from '../../models/email-address.model';

@Component({
  selector: 'app-edit-email-modal',
  templateUrl: './edit-email-modal.component.html',
  styleUrls: ['./edit-email-modal.component.css']
})
export class EditEmailModalComponent {
  @Input() form!: FormGroup;
  @Input() email!: EmailAddress | null;
  @Output() save = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  onSave(): void {
    if (this.form.valid) {
      this.save.emit();
    }
  }

  onClose(): void {
    this.close.emit();
  }
}

