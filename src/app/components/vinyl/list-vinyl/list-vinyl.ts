import { VinylDto } from './../../../domain/vinyl.model';
import { VinylService } from '../../../service/vinyl.service';
import {
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { DeleteData } from '../../shared/delete-data/delete-data';
import { AlertService } from '../../../service/alert.service';
import { VinylUpdate } from '../vinyl-update/vinyl-update';
import { ListenBadge } from '../../shared/listen-badge/listen-badge';
import { createInfiniteCollection } from '../../shared/infinite-collection';
@Component({
  selector: 'app-list-vinyl',
  imports: [CurrencyPipe, DeleteData, VinylUpdate, ListenBadge],
  templateUrl: './list-vinyl.html',
  styleUrl: './list-vinyl.css',
})
export class ListVinyl implements OnInit {
  private readonly alert = inject(AlertService);
  protected readonly vinylService = inject(VinylService);
  private readonly loadMoreButton = viewChild<ElementRef<HTMLButtonElement>>('loadMoreButton');

  readonly isLoading = signal(true);
  readonly showModalUpdate = signal(false);
  readonly showModalDelete = signal(false);
  readonly searchTerm = this.vinylService.searchTerm;
  readonly idSelected = signal('');
  readonly vinylSelected = signal<VinylDto | null>(null);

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

  private readonly infiniteCollection = createInfiniteCollection(
    this.filteredVinyls,
    this.searchTerm,
    this.isLoading,
    this.loadMoreButton
  );

  readonly visibleVinyls = this.infiniteCollection.visibleItems;
  readonly hasMoreVinyls = this.infiniteCollection.hasMoreItems;

  ngOnInit(): void {
    this.vinylService.get().subscribe({
      next: () => this.isLoading.set(false),
      error: () => this.isLoading.set(false),
    });
  }

  loadMore(): void {
    this.infiniteCollection.loadMore();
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
