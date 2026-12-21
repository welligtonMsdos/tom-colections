import { CurrencyPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, Observable } from 'rxjs';
import { ConcertPriceByYearDto } from '../../domain/concert.model';
import { VinylDto } from '../../domain/vinyl.model';
import { ConcertService } from '../../service/concert.service';
import { VinylService } from '../../service/vinyl.service';
import { CdService } from '../../service/cd.service';
import { CassetteService } from '../../service/cassette.service';
import { ListeningAlbum } from '../../domain/listening.model';

interface ListeningRanking {
  id: string;
  title: string;
  mediaLabel: string;
  albums: WritableSignal<ListeningAlbum[]>;
  isLoading: WritableSignal<boolean>;
  loadError: WritableSignal<boolean>;
  fetch: () => Observable<ListeningAlbum[]>;
}

function createRanking(
  id: string,
  title: string,
  mediaLabel: string,
  fetch: () => Observable<ListeningAlbum[]>,
): ListeningRanking {
  return {
    id,
    title,
    mediaLabel,
    albums: signal<ListeningAlbum[]>([]),
    isLoading: signal(true),
    loadError: signal(false),
    fetch,
  };
}

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly vinylService = inject(VinylService);
  private readonly cdService = inject(CdService);
  private readonly cassetteService = inject(CassetteService);
  private readonly concertService = inject(ConcertService);
  private readonly destroyRef = inject(DestroyRef);

  readonly concertPricesByYear = signal<ConcertPriceByYearDto[]>([]);
  readonly isConcertLoading = signal<boolean>(true);
  readonly concertLoadError = signal<boolean>(false);
  readonly totalSpent = computed<number>(() =>
    this.concertPricesByYear().reduce(
      (total, item) => total + Math.round(item.totalPrice * 100),
      0
    ) / 100
  );

  readonly rankings: readonly ListeningRanking[] = [
    createRanking('most-listened-title', 'Top 5 LPs mais ouvidos', 'LPs',
      () => this.vinylService.getMostListened()),
    createRanking('most-listened-cds-title', 'Top 5 CDs mais ouvidos', 'CDs',
      () => this.cdService.getMostListened()),
    createRanking('most-listened-cassettes-title', 'Top 5 fitas K7 mais ouvidas', 'fitas K7',
      () => this.cassetteService.getMostListened()),
  ];

  readonly mostExpensive = signal<VinylDto[]>([]);
  readonly cheapest = signal<VinylDto[]>([]);
  readonly isLoading = signal(true);
  readonly loadError = signal(false);

  ngOnInit(): void {
    this.concertService
      .getPriceByYear()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pricesByYear) => {
          this.concertPricesByYear.set(
            [...pricesByYear].sort((first, second) => first.year - second.year)
          );
          this.isConcertLoading.set(false);
        },
        error: () => {
          this.concertLoadError.set(true);
          this.isConcertLoading.set(false);
        },
      });

    for (const ranking of this.rankings) {
      ranking.fetch()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: albums => {
            ranking.albums.set(albums);
            ranking.isLoading.set(false);
          },
          error: () => {
            ranking.loadError.set(true);
            ranking.isLoading.set(false);
          },
        });
    }

    forkJoin({
      mostExpensive: this.vinylService.getMostExpensive(),
      cheapest: this.vinylService.getThreeCheapest(),
    }).subscribe({
      next: ({ mostExpensive, cheapest }) => {
        this.mostExpensive.set(mostExpensive);
        this.cheapest.set(cheapest);
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.isLoading.set(false);
      },
    });
  }
}
