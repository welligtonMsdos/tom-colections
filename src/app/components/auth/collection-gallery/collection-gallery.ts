import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CollectionPath } from '../../../domain/collection-path.model';
import { CollectionPathService } from '../../../service/collection-path.service';

@Component({
  selector: 'app-collection-gallery',
  templateUrl: './collection-gallery.html',
  styleUrl: './collection-gallery.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CollectionGallery {
  private readonly featuredPathKey = 'collection-gallery-featured-path';

  readonly paths = signal<CollectionPath[]>([]);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);

  private readonly collectionPathService = inject(CollectionPathService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.loadPaths();
  }

  loadPaths(): void {
    this.isLoading.set(true);
    this.hasError.set(false);

    this.collectionPathService
      .getPaths()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (paths) => {
          const seenPaths = new Set<string>();
          const validPaths = paths.filter(
            (item) => {
              if (
                !item.path ||
                !['cd', 'vinyl', 'cassette'].includes(item.tag) ||
                seenPaths.has(item.path)
              ) {
                return false;
              }

              seenPaths.add(item.path);
              return true;
            },
          );

          this.paths.set(this.createCollage(validPaths));
          this.isLoading.set(false);
        },
        error: () => {
          this.hasError.set(true);
          this.isLoading.set(false);
        },
      });
  }

  private createCollage(paths: CollectionPath[]): CollectionPath[] {
    if (paths.length === 0) {
      return [];
    }

    let previousPath: string | null = null;

    try {
      previousPath = sessionStorage.getItem(this.featuredPathKey);
    } catch {
      // The collage still works when browser storage is unavailable.
    }

    const previousIndex = paths.findIndex((item) => item.path === previousPath);
    const featuredIndex = previousIndex >= 0
      ? (previousIndex + 1) % paths.length
      : Math.floor(Math.random() * paths.length);
    const featured = paths[featuredIndex];

    try {
      sessionStorage.setItem(this.featuredPathKey, featured.path);
    } catch {
      // A new selection will be made on the next page load.
    }

    const remaining = paths.filter((item) => item.path !== featured.path);

    return [featured, ...this.shuffle(remaining)].slice(0, 7);
  }

  private shuffle(paths: CollectionPath[]): CollectionPath[] {
    const shuffled = [...paths];

    for (let index = shuffled.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }

    return shuffled;
  }
}
