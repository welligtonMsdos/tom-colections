import {
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { VinylDto } from '../../../domain/vinyl.model';
import { VinylService } from '../../../service/vinyl.service';

@Component({
  selector: 'app-vinyl-listen-badge',
  standalone: true,
  templateUrl: './vinyl-listen-badge.html',
})
export class VinylListenBadge {
  private readonly vinylService = inject(VinylService);
  private readonly destroyRef = inject(DestroyRef);

  readonly guid = input.required<string>();
  readonly listenCount = input.required<number>();
  readonly albumLabel = input('');
  readonly listenRegistered = output<VinylDto>();
  readonly isSaving = signal(false);
  readonly saveError = signal(false);

  registerListen(): void {
    if (this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.saveError.set(false);

    this.vinylService
      .registerListen(this.guid())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: vinyl => this.listenRegistered.emit(vinyl),
        error: () => this.saveError.set(true),
      });
  }
}
