import { AlertService } from './../../../service/alert.service';
import { VinylService } from './../../../service/vinyl.service';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { VinylDto } from './../../../domain/vinyl.model';
import { Component, input, effect, inject, output, signal } from '@angular/core';
import { VinylUpdateDto } from '../../../domain/vinyl.model';

@Component({
  selector: 'app-vinyl-update',
  imports: [ReactiveFormsModule],
  templateUrl: './vinyl-update.html',
})
export class VinylUpdate {

  vinyl = input.required<VinylDto>();

  constructor() {

    effect(() => {
      const vinylData = this.vinyl();
      if (vinylData) {
        this.vinylForm.patchValue({
          artist: vinylData.artist,
          album: vinylData.album,
          year: vinylData.year,
          photo: vinylData.photo,
          price: vinylData.price,
        });
      }
    });
  }

  private fb = inject(FormBuilder).nonNullable;
  private vinylService = inject(VinylService);
  private alert = inject(AlertService);
  close = output<void>();
  saved = output<VinylDto>();

  updateErrorMessage = () => {};

  errorMessage = signal<string | null>(null);

  isLoading = signal(false);

   vinylForm = this.fb.group({
    artist: ['', [Validators.required, Validators.minLength(2)]],
    album: ['', [Validators.required, Validators.minLength(3)]],
    year: [0, [Validators.required]],
    photo: ['', Validators.required],
    price: [0, Validators.required]
  });

  save() {
    if (this.vinylForm.valid) {

      this.isLoading.set(true);

      this.errorMessage.set(null);

      const vinylData: VinylUpdateDto = this.vinylForm.getRawValue();

      this.vinylService.put(vinylData, this.vinyl().guid).subscribe({
        next: (response) => {
          this.alert.showSuccess('LP atualizado com sucesso!');

          this.saved.emit(response);

          this.close.emit();
        },
        error: (err) => {
          this.isLoading.set(false);

          const apiErrors = err.error?.errors;

          if (apiErrors) {

            const messages = Object.values(apiErrors).flat() as string[];

            this.errorMessage.set(messages.join(' | '));

          } else {
            this.errorMessage.set(err.error?.message);
          }
        }
      });

    }
  }

}
