import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ArtistAlbum } from '../domain/artist-album.model';
import { ArtistAlbumsService } from './artist-albums.service';

describe('ArtistAlbumsService', () => {
  let service: ArtistAlbumsService;
  let http: HttpTestingController;

  const album = {
    guid: 'same-guid',
    artist: 'Legião Urbana',
    album: 'Dois',
    year: 1986,
    photo: '',
    price: 10,
    listenCount: 0,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ArtistAlbumsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('combines all three collections, retains copies and orders albums by artist and year', () => {
    const received = jasmine.createSpy('received');
    service.getAll().subscribe(received);

    const vinyls = http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls'));
    const cds = http.expectOne(req => req.url.toLowerCase().endsWith('/cds'));
    const cassettes = http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes'));

    expect(vinyls.request.method).toBe('GET');
    expect(cds.request.method).toBe('GET');
    expect(cassettes.request.method).toBe('GET');

    vinyls.flush([album]);
    cds.flush([album, { ...album, guid: 'early', year: 1985 }]);
    expect(received).not.toHaveBeenCalled();
    cassettes.flush([album]);

    expect(received).toHaveBeenCalledWith([
      { ...album, guid: 'early', year: 1985, format: 'cd' },
      { ...album, format: 'cd' },
      { ...album, format: 'k7' },
      { ...album, format: 'vinyl' },
    ]);
  });

  it('returns an empty collection when all formats are empty', () => {
    const received = jasmine.createSpy('received');
    service.getAll().subscribe(received);

    http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cds')).flush([]);
    http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes')).flush([]);

    expect(received).toHaveBeenCalledWith([]);
  });

  it('reports a failed request rather than treating an incomplete collection as complete', () => {
    const received = jasmine.createSpy('received');
    const error = jasmine.createSpy('error');
    service.getAll().subscribe({ next: received, error });

    const vinyls = http.expectOne(req => req.url.toLowerCase().endsWith('/vinyls'));
    const cds = http.expectOne(req => req.url.toLowerCase().endsWith('/cds'));
    const cassettes = http.expectOne(req => req.url.toLowerCase().endsWith('/cassettes'));

    vinyls.flush([album]);
    cds.flush('failure', { status: 500, statusText: 'Server error' });

    expect(error).toHaveBeenCalled();
    expect(received).not.toHaveBeenCalled();
    expect(cassettes.cancelled).toBeTrue();
  });

  it('matches the artist partially regardless of case, accents or surrounding whitespace', () => {
    const albums: ArtistAlbum[] = [
      { ...album, format: 'vinyl' },
      { ...album, format: 'cd' },
      { ...album, artist: 'Other', album: 'Legião Urbana', format: 'k7' },
    ];

    expect(service.filterByArtist(albums, '  LEGIAO  ')).toEqual(albums.slice(0, 2));
    expect(service.filterByArtist(albums, 'Dois')).toEqual([]);
    expect(service.filterByArtist(albums, '  ')).toEqual(albums);
  });
});
