import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormGroup } from '@angular/forms';

@Component({
  selector: 'app-add-email-modal',
  templateUrl: './add-email-modal.component.html',
  styleUrls: ['./add-email-modal.component.css']
})
export class AddEmailModalComponent {
  @Input() form!: FormGroup;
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

