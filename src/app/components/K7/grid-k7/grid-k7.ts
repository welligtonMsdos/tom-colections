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
import { CassetteService } from '../../../service/cassette.service';
import { AlertService } from '../../../service/alert.service';
import { CassetteDto } from '../../../domain/cassette.model';
import { CassetteUpdate } from '../cassette-update/cassette-update';
import { DeleteData } from '../../shared/delete-data/delete-data';
import { ListenBadge } from '../../shared/listen-badge/listen-badge';
import { createInfiniteCollection } from '../../shared/infinite-collection';

@Component({
  selector: 'app-grid-k7',
  imports: [CurrencyPipe, CassetteUpdate, DeleteData, ListenBadge],
  templateUrl: './grid-k7.html',
  styleUrl: './grid-k7.css',
})
export class GridK7 implements OnInit {
  private readonly loadMoreButton = viewChild<ElementRef<HTMLButtonElement>>('loadMoreButton');
  protected readonly cassetteService = inject(CassetteService);
  private readonly alert = inject(AlertService);

  protected readonly isLoading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly searchTerm = this.cassetteService.searchTerm;
  protected readonly showModalUpdate = signal(false);
  protected readonly showModalDelete = signal(false);
  protected readonly selectedCassette = signal<CassetteDto | null>(null);
  protected readonly selectedGuid = signal('');

  protected readonly filteredK7s = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const items = this.cassetteService.cassettes();

    if (!term) {
      return items;
    }

    return items.filter(item =>
      item.album.toLowerCase().includes(term) ||
      item.artist.toLowerCase().includes(term)
    );
  });

  private readonly infiniteCollection = createInfiniteCollection(
    this.filteredK7s,
    this.searchTerm,
    this.isLoading,
    this.loadMoreButton
  );

  protected readonly visibleK7s = this.infiniteCollection.visibleItems;
  protected readonly hasMoreK7s = this.infiniteCollection.hasMoreItems;

  ngOnInit(): void {
    this.loadCassettes();
  }

  protected loadCassettes(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.cassetteService.get().subscribe({
      next: () => this.isLoading.set(false),
      error: () => {
        this.loadError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  protected loadMore(): void {
    this.infiniteCollection.loadMore();
  }

  protected editCassette(guid: string): void {
    this.cassetteService.getByGuid(guid).subscribe({
      next: (cassette) => {
        this.selectedCassette.set(cassette);
        this.showModalUpdate.set(true);
      },
      error: () => this.alert.showError('Não foi possível carregar a fita.'),
    });
  }

  protected confirmDelete(guid: string): void {
    this.selectedGuid.set(guid);
    this.showModalDelete.set(true);
  }

  protected deleteCassette(): void {
    this.cassetteService.delete(this.selectedGuid()).subscribe({
      next: () => {
        this.alert.showSuccess('Fita excluída com sucesso!');
        this.showModalDelete.set(false);
      },
      error: () => this.alert.showError('Não foi possível excluir a fita.'),
    });
  }

}
