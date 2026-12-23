import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AlbumFormat, RandomAlbum } from '../../domain/random-album.model';
import { RandomAlbumService } from '../../service/random-album.service';

@Component({
  selector: 'app-random-album',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './random-album.html',
  styleUrl: './random-album.css',
})
export class RandomAlbumPage implements OnInit {
  private readonly service = inject(RandomAlbumService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formats: Record<AlbumFormat, string> = {
    vinyl: 'Vinil',
    cd: 'CD',
    k7: 'K7',
  };

  readonly album = signal<RandomAlbum | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly loadError = signal(false);
  readonly saveError = signal(false);
  readonly imageFailed = signal(false);
  readonly busy = computed(() => this.isLoading() || this.isSaving());
  readonly formatLabel = computed(() => {
    const album = this.album();
    return album ? this.formats[album.format] : '';
  });

  ngOnInit(): void {
    this.draw();
  }

  draw(): void {
    if (this.busy()) {
      return;
    }

    this.isLoading.set(true);
    this.loadError.set(false);
    this.saveError.set(false);

    this.service.getRandom(this.album() ?? undefined)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: album => {
          this.imageFailed.set(false);
          this.album.set(album);
        },
        error: () => this.loadError.set(true),
      });
  }

  registerListen(): void {
    const album = this.album();

    if (this.busy() || !album) {
      return;
    }

    this.isSaving.set(true);
    this.saveError.set(false);

    this.service.registerListen(album)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: updated => this.album.set(updated),
        error: () => this.saveError.set(true),
      });
  }
}
