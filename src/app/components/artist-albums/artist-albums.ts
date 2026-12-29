import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ArtistAlbum } from '../../domain/artist-album.model';
import { AlbumFormat } from '../../domain/random-album.model';
import { ArtistAlbumsService } from '../../service/artist-albums.service';
import { createInfiniteCollection } from '../shared/infinite-collection';

@Component({
  selector: 'app-artist-albums',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './artist-albums.html',
})
export class ArtistAlbumsPage implements OnInit {
  private readonly service = inject(ArtistAlbumsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loadMoreButton = viewChild<ElementRef<HTMLButtonElement>>('loadMoreButton');

  readonly albums = signal<ArtistAlbum[]>([]);
  readonly searchTerm = signal('');
  readonly isLoading = signal(false);
  readonly loadError = signal(false);
  readonly failedImages = signal<ReadonlySet<string>>(new Set());

  readonly formatLabels: Record<AlbumFormat, string> = {
    vinyl: 'Vinil',
    cd: 'CD',
    k7: 'K7',
  };

  readonly filteredAlbums = computed(() =>
    this.service.filterByArtist(this.albums(), this.searchTerm())
  );

  private readonly infiniteCollection = createInfiniteCollection(
    this.filteredAlbums,
    this.searchTerm,
    this.isLoading,
    this.loadMoreButton,
  );

  readonly visibleAlbums = this.infiniteCollection.visibleItems;
  readonly hasMoreAlbums = this.infiniteCollection.hasMoreItems;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.loadError.set(false);
    this.albums.set([]);
    this.failedImages.set(new Set());

    this.service.getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: albums => this.albums.set(albums),
        error: () => this.loadError.set(true),
      });
  }

  loadMore(): void {
    this.infiniteCollection.loadMore();
  }

  albumKey(album: ArtistAlbum): string {
    return album.format + ':' + album.guid;
  }

  markImageFailed(album: ArtistAlbum): void {
    this.failedImages.update(images => new Set([...images, this.albumKey(album)]));
  }
}
