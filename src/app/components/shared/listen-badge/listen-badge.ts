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
import { ListeningAlbum, ListeningService } from '../../../domain/listening.model';

@Component({
  selector: 'app-listen-badge',
  standalone: true,
  templateUrl: './listen-badge.html',
})
export class ListenBadge {
  private readonly destroyRef = inject(DestroyRef);

  readonly service = input.required<ListeningService>();
  readonly guid = input.required<string>();
  readonly listenCount = input.required<number>();
  readonly albumLabel = input('');
  readonly listenRegistered = output<ListeningAlbum>();
  readonly isSaving = signal(false);
  readonly saveError = signal(false);

  registerListen(): void {
    if (this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.saveError.set(false);

    this.service()
      .registerListen(this.guid())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false))
      )
      .subscribe({
        next: album => this.listenRegistered.emit(album),
        error: () => this.saveError.set(true),
      });
  }
}
