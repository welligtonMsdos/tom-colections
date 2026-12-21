import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { ListeningAlbum } from '../../domain/listening.model';
import { ConcertService } from '../../service/concert.service';
import { VinylService } from '../../service/vinyl.service';
import { CdService } from '../../service/cd.service';
import { CassetteService } from '../../service/cassette.service';
import { Dashboard } from './dashboard';

describe('Dashboard listening rankings', () => {
  const album = (count: number, label = 'Album'): ListeningAlbum => ({
    guid: String(count), artist: 'Artist', album: `${label} ${count}`,
    year: 2020, photo: '', listenCount: count,
  });

  function setup(
    vinyl: Observable<ListeningAlbum[]>,
    cd: Observable<ListeningAlbum[]> = of([]),
    cassette: Observable<ListeningAlbum[]> = of([]),
  ) {
    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        { provide: VinylService, useValue: {
          getMostExpensive: () => of([]), getThreeCheapest: () => of([]),
          getMostListened: () => vinyl,
        } },
        { provide: CdService, useValue: { getMostListened: () => cd } },
        { provide: CassetteService, useValue: { getMostListened: () => cassette } },
        { provide: ConcertService, useValue: { getPriceByYear: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    return fixture;
  }

  const section = (element: HTMLElement, id: string) =>
    element.querySelector(`section[aria-labelledby="${id}"]`)!;

  it('shows the vinyl, CD and K7 rankings separately in API order', () => {
    const fixture = setup(
      of([album(9, 'LP'), album(5, 'LP'), album(1, 'LP')]),
      of([album(8, 'CD'), album(3, 'CD')]),
      of([album(7, 'K7'), album(2, 'K7')]),
    );
    const element = fixture.nativeElement as HTMLElement;
    const vinylRows = section(element, 'most-listened-title').querySelectorAll('ol li');
    const cdRows = section(element, 'most-listened-cds-title').querySelectorAll('ol li');
    const k7Rows = section(element, 'most-listened-cassettes-title').querySelectorAll('ol li');
    expect(vinylRows.length).toBe(3);
    expect(vinylRows[0].textContent).toContain('LP 9');
    expect(vinylRows[0].textContent).toContain('9 audições');
    expect(vinylRows[2].textContent).toContain('1 audição');
    expect(cdRows.length).toBe(2);
    expect(cdRows[0].textContent).toContain('CD 8');
    expect(cdRows[1].textContent).toContain('3 audições');
    expect(k7Rows.length).toBe(2);
    expect(k7Rows[0].textContent).toContain('K7 7');
    expect(k7Rows[1].textContent).toContain('2 audições');
  });

  it('uses the theme-aware badge styling for every listening ranking', () => {
    const fixture = setup(
      of([album(9, 'LP')]),
      of([album(8, 'CD')]),
      of([album(7, 'K7')]),
    );
    const element = fixture.nativeElement as HTMLElement;
    const badges = element.querySelectorAll('.dashboard-vinyl .badge');

    expect(badges.length).toBe(3);
    for (const badge of badges) {
      expect(badge.classList.contains('bg-body-tertiary')).toBeTrue();
      expect(badge.classList.contains('text-primary')).toBeTrue();
      expect(badge.classList.contains('border')).toBeTrue();
      expect(badge.classList.contains('text-bg-primary')).toBeFalse();
    }
  });

  it('displays the empty state for each medium without listens', () => {
    const fixture = setup(of([]));
    const element = fixture.nativeElement as HTMLElement;
    for (const id of ['most-listened-title', 'most-listened-cds-title', 'most-listened-cassettes-title']) {
      expect(section(element, id).textContent).toContain('Nenhuma audição registrada');
    }
  });

  it('shows an isolated ranking error without hiding the other rankings or indicators', () => {
    const fixture = setup(of([album(9, 'LP')]), throwError(() => new Error('offline')), of([album(7, 'K7')]));
    const element = fixture.nativeElement as HTMLElement;
    expect(section(element, 'most-listened-cds-title').querySelector('[role="alert"]')).not.toBeNull();
    expect(section(element, 'most-listened-title').textContent).toContain('LP 9');
    expect(section(element, 'most-listened-cassettes-title').textContent).toContain('K7 7');
    expect(element.textContent).toContain('LPs mais caros');
  });

  it('loads each ranking independently', () => {
    const pending = new Subject<ListeningAlbum[]>();
    const fixture = setup(of([]), pending, of([album(7, 'K7')]));
    const element = fixture.nativeElement as HTMLElement;
    expect(section(element, 'most-listened-cds-title').querySelector('[role="status"]')).not.toBeNull();
    expect(section(element, 'most-listened-cassettes-title').textContent).toContain('K7 7');
    pending.next([album(8, 'CD')]);
    pending.complete();
    fixture.detectChanges();
    expect(section(element, 'most-listened-cds-title').textContent).toContain('CD 8');
  });
});
