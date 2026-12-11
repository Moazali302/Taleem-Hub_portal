import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  COMPLAINT_CATEGORY_OPTIONS,
  COMPLAINT_MODULE_OPTIONS,
  COMPLAINT_PRIORITY_OPTIONS,
  ComplaintCategory,
  ComplaintModule,
  ComplaintPriority,
} from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'application/pdf']);
const ALLOWED_EXTENSIONS = /\.(png|jpe?g|pdf)$/i;

@Component({
  selector: 'app-raise-complaint',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './raise-complaint.html',
  styleUrl: './raise-complaint.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RaiseComplaintComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly complaintsService = inject(ComplaintsService);
  private readonly router = inject(Router);
  private readonly toaster = inject(ToastService);

  readonly categoryOptions = COMPLAINT_CATEGORY_OPTIONS;
  readonly moduleOptions = COMPLAINT_MODULE_OPTIONS;
  readonly priorityOptions = COMPLAINT_PRIORITY_OPTIONS;
  readonly files = signal<File[]>([]);
  readonly fileError = signal('');
  readonly submitError = signal('');
  readonly isSubmitting = signal(false);

  readonly form = this.formBuilder.nonNullable.group({
    category: ['BUG_TECHNICAL' as ComplaintCategory, Validators.required],
    module: ['ATTENDANCE' as ComplaintModule, Validators.required],
    subject: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)]],
    priority: ['LOW' as ComplaintPriority, Validators.required],
    description: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(5000)]],
    stepsToReproduce: ['', Validators.maxLength(5000)],
  });

  get showStepsToReproduce(): boolean {
    return this.form.controls.category.value === 'BUG_TECHNICAL';
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = Array.from(input.files ?? []);
    input.value = '';
    this.fileError.set('');

    const accepted: File[] = [];
    for (const file of selected) {
      if (!ALLOWED_EXTENSIONS.test(file.name)
        || (file.type && !ALLOWED_MIME_TYPES.has(file.type))) {
        this.fileError.set(`${file.name}: only PNG, JPG/JPEG, and PDF files are allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        this.fileError.set(`${file.name}: each attachment must be 5 MB or smaller.`);
        continue;
      }
      accepted.push(file);
    }

    const combined = [...this.files(), ...accepted];
    if (combined.length > MAX_FILES) {
      this.fileError.set(`You can attach up to ${MAX_FILES} files.`);
      this.files.set(combined.slice(0, MAX_FILES));
      return;
    }
    this.files.set(combined);
  }

  removeFile(index: number): void {
    this.files.update((items) => items.filter((_, fileIndex) => fileIndex !== index));
    this.fileError.set('');
  }

  isInvalid(controlName: 'category' | 'module' | 'subject' | 'priority' | 'description' | 'stepsToReproduce'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  submit(): void {
    if (this.isSubmitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const subject = values.subject.trim();
    const description = values.description.trim();
    if (!subject || !description) {
      this.form.controls.subject.markAsTouched();
      this.form.controls.description.markAsTouched();
      return;
    }

    this.submitError.set('');
    this.isSubmitting.set(true);
    this.complaintsService.createSchoolComplaint({
      subject,
      description,
      category: values.category,
      module: values.module,
      priority: values.priority,
      ...(this.showStepsToReproduce && values.stepsToReproduce.trim()
        ? { stepsToReproduce: values.stepsToReproduce.trim() }
        : {}),
      attachments: this.files(),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: () => {
        this.toaster.success('Complaint submitted successfully.');
        void this.router.navigate(['/admin/complaints']);
      },
      error: (error: unknown) => {
        this.submitError.set(getHttpErrorMessage(error));
      },
    });
  }
}
