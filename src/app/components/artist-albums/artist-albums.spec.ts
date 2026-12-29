import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArtistAlbumsPage } from './artist-albums';

describe('ArtistAlbumsPage', () => {
  let fixture: ComponentFixture<ArtistAlbumsPage>;
  let component: ArtistAlbumsPage;
  let http: HttpTestingController;

  const album = {
    guid: 'same-guid',
    artist: 'Legião Urbana',
    album: 'Dois',
    year: 1986,
    photo: '',
    price: 0,
    listenCount: 0,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArtistAlbumsPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ArtistAlbumsPage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function inputSearch(value: string): void {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#artist-search');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('shows albums from every format using separate cards, and filters only by artist', () => {
    expect(fixture.nativeElement.textContent).toContain('Carregando álbuns');
    http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls')).flush([album]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cds')).flush([album]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes')).flush([
      album,
      { ...album, guid: 'other', artist: 'Queen', album: 'A Night at the Opera' },
    ]);
    fixture.detectChanges();

    inputSearch('LEGIAO');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(3);
    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('.badge') as NodeListOf<HTMLElement>,
    ).map(badge => badge.textContent?.trim());
    expect(badges.sort()).toEqual(['CD', 'K7', 'Vinil']);
    expect(fixture.nativeElement.textContent).toContain('3 álbuns encontrados');
    expect(fixture.nativeElement.textContent).toContain('Capa indisponível');

    inputSearch('Dois');
    expect(fixture.nativeElement.textContent).toContain('Nenhum álbum encontrado');

    fixture.nativeElement.querySelector('[aria-label="Limpar busca"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(4);
    http.expectNone(req => req.method === 'GET');
  });

  it('shows batches of ten and resets the limit on a different search', () => {
    const albums = Array.from({ length: 15 }, (_, index) => ({
      ...album,
      guid: String(index),
      album: 'Álbum ' + index,
    }));

    http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls')).flush(albums);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cds')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes')).flush([]);
    expect(component.visibleAlbums().length).toBe(10);

    component.loadMore();
    expect(component.visibleAlbums().length).toBe(15);

    inputSearch('Legião');
    expect(component.visibleAlbums().length).toBe(10);
  });

  it('renders an empty collection', () => {
    http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cds')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes')).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sua coleção está vazia');
  });

  it('reports an error and retries all formats', () => {
    const vinyls = http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls'));
    const cds = http.expectOne(req => req.url.toLowerCase().endsWith('/cds'));
    const cassettes = http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes'));

    vinyls.flush([album]);
    cds.flush('failure', { status: 503, statusText: 'Unavailable' });
    expect(cassettes.cancelled).toBeTrue();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(0);
    fixture.nativeElement.querySelector('.alert button').click();

    http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cds')).flush([album]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes')).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(1);
    expect(component.loadError()).toBeFalse();
  });
});
