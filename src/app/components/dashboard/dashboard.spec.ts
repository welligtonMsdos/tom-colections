import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { VinylDto } from '../../domain/vinyl.model';
import { ConcertService } from '../../service/concert.service';
import { VinylService } from '../../service/vinyl.service';
import { Dashboard } from './dashboard';

describe('Dashboard listening ranking', () => {
  const album = (count: number): VinylDto => ({
    guid: String(count), artist: 'Artist', album: `Album ${count}`,
    year: 2020, photo: '', price: 100, listenCount: count,
  });

  function setup(ranking: Observable<VinylDto[]>) {
    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        { provide: VinylService, useValue: {
          getMostExpensive: () => of([]), getThreeCheapest: () => of([]),
          getMostListened: () => ranking,
        } },
        { provide: ConcertService, useValue: { getPriceByYear: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    return fixture;
  }

  it('shows albums and listen counts in the order received from the API', () => {
    const fixture = setup(of([album(9), album(5), album(1)]));
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('ol li');
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('Album 9');
    expect(rows[0].textContent).toContain('9 audições');
    expect(rows[2].textContent).toContain('1 audição');
  });

  it('displays the empty state when there are no listens', () => {
    const fixture = setup(of([] as VinylDto[]));
    expect(fixture.nativeElement.textContent).toContain('Nenhuma audição registrada');
  });

  it('shows the ranking error without hiding other indicators', () => {
    const fixture = setup(throwError(() => new Error('offline')));
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar os discos mais ouvidos');
    expect(fixture.nativeElement.textContent).toContain('LPs mais caros');
  });
});
