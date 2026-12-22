import { VinylDto } from './../../../domain/vinyl.model';
import { VinylService } from '../../../service/vinyl.service';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DeleteData } from '../../shared/delete-data/delete-data';
import { AlertService } from '../../../service/alert.service';
import { VinylUpdate } from '../vinyl-update/vinyl-update';
import { ListenBadge } from '../../shared/listen-badge/listen-badge';
@Component({
  selector: 'app-list-vinyl',
  imports: [CurrencyPipe, DeleteData, VinylUpdate, ListenBadge],
  templateUrl: './list-vinyl.html',
  styleUrl: './list-vinyl.css',
})
export class ListVinyl implements OnInit {
  private readonly alert = inject(AlertService);
  protected readonly vinylService = inject(VinylService);
  private readonly batchSize = 10;
  private readonly loadMoreButton = viewChild<ElementRef<HTMLButtonElement>>('loadMoreButton');

  readonly isLoading = signal(true);
  readonly showModalUpdate = signal(false);
  readonly showModalDelete = signal(false);
  readonly searchTerm = this.vinylService.searchTerm;
  readonly idSelected = signal('');
  readonly vinylSelected = signal<VinylDto | null>(null);

  private readonly visibleLimit = linkedSignal(() => {
    this.searchTerm();
    return this.batchSize;
  });

  readonly filteredVinyls = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const allVinyls = this.vinylService.vinyls() || [];

    if (!term) {
      return allVinyls;
    }

    return allVinyls.filter(vinyl =>
      vinyl.album.toLowerCase().includes(term) ||
      vinyl.artist.toLowerCase().includes(term)
    );
  });

  readonly visibleVinyls = computed(() =>
    this.filteredVinyls().slice(0, this.visibleLimit())
  );

  readonly hasMoreVinyls = computed(() =>
    this.visibleVinyls().length < this.filteredVinyls().length
  );

  constructor() {
    afterRenderEffect({
      read: (onCleanup) => {
        const button = this.loadMoreButton()?.nativeElement;
        const limit = this.visibleLimit();

        if (!button || typeof IntersectionObserver === 'undefined') {
          return;
        }

        let active = true;
        const observer = new IntersectionObserver(entries => {
          if (
            active &&
            this.visibleLimit() === limit &&
            entries.some(entry => entry.isIntersecting)
          ) {
            this.loadMore();
          }
        });

        observer.observe(button);

        onCleanup(() => {
          active = false;
          observer.disconnect();
        });
      },
    });
  }

  ngOnInit(): void {
    this.vinylService.get().subscribe({
      next: () => this.isLoading.set(false),
      error: () => this.isLoading.set(false),
    });
  }

  loadMore(): void {
    if (this.isLoading() || !this.hasMoreVinyls()) {
      return;
    }

    this.visibleLimit.update(limit =>
      Math.min(limit + this.batchSize, this.filteredVinyls().length)
    );
  }

  editVinyl(guid: string) {
    this.isLoading.set(true);

    this.vinylService.getByGuid(guid).subscribe({
      next: (response) => {
        this.vinylSelected.set(response);
        this.showModalUpdate.set(true);
        this.isLoading.set(false);
      },
      error: () => {
        this.alert.showError('Error loading vinyl data');
        this.isLoading.set(false);
        }
      });
    }

  delete() {
    this.isLoading.set(true);

    const id = this.idSelected();

    this.vinylService.delete(id).subscribe({
      next: () => {
        this.alert.showSuccess('LP excluído com sucesso!');
        this.finally();
      },
      error: (err) => {
        this.alert.showError(err.error?.message);
        this.finally();
      }
    });
  }

  private finally() {
    this.isLoading.set(false);    
    this.showModalUpdate.set(false);
    this.showModalDelete.set(false);
  }

}
