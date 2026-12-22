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
import { CdDto } from '../../../domain/cd.model';
import { CdService } from '../../../service/cd.service';
import { AlertService } from '../../../service/alert.service';
import { DeleteData } from '../../shared/delete-data/delete-data';
import { CdUpdate } from '../cd-update/cd-update';
import { ListenBadge } from '../../shared/listen-badge/listen-badge';
import { createInfiniteCollection } from '../../shared/infinite-collection';

@Component({
  selector: 'app-list-cd',
  imports: [CurrencyPipe, DeleteData, CdUpdate, ListenBadge],
  templateUrl: './list-cd.html',
  styleUrl: './list-cd.css',
})
export class ListCd implements OnInit {
  private readonly loadMoreButton = viewChild<ElementRef<HTMLButtonElement>>('loadMoreButton');
  private readonly alert = inject(AlertService);
  protected readonly cdService = inject(CdService);

  readonly isLoading = signal(true);
  readonly loadError = signal(false);
  readonly showModalUpdate = signal(false);
  readonly showModalDelete = signal(false);
  readonly searchTerm = this.cdService.searchTerm;
  readonly idSelected = signal('');
  readonly cdSelected = signal<CdDto | null>(null);

  readonly filteredCds = computed(() => {
    const term: string = this.searchTerm().toLowerCase().trim();
    const cds: CdDto[] = this.cdService.cds();

    if (!term) {
      return cds;
    }

    return cds.filter(cd =>
      cd.album.toLowerCase().includes(term)
      || cd.artist.toLowerCase().includes(term)
    );
  });

  private readonly infiniteCollection = createInfiniteCollection(
    this.filteredCds,
    this.searchTerm,
    this.isLoading,
    this.loadMoreButton
  );

  readonly visibleCds = this.infiniteCollection.visibleItems;
  readonly hasMoreCds = this.infiniteCollection.hasMoreItems;

  ngOnInit(): void {
    this.loadCds();
  }

  loadCds(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.cdService.get().subscribe({
      next: () => this.isLoading.set(false),
      error: () => {
        this.loadError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  loadMore(): void {
    this.infiniteCollection.loadMore();
  }

  editCd(guid: string): void {
    this.isLoading.set(true);
    this.cdService.getByGuid(guid).subscribe({
      next: (cd: CdDto) => {
        this.cdSelected.set(cd);
        this.showModalUpdate.set(true);
        this.isLoading.set(false);
      },
      error: () => {
        this.alert.showError('Não foi possível carregar os dados do CD.');
        this.isLoading.set(false);
      },
    });
  }

  delete(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.cdService.delete(this.idSelected()).subscribe({
      next: () => {
        this.alert.showSuccess('CD excluído com sucesso!');
        this.isLoading.set(false);
        this.showModalDelete.set(false);
      },
      error: () => {
        this.alert.showError('Não foi possível excluir o CD.');
        this.isLoading.set(false);
      },
    });
  }
}
