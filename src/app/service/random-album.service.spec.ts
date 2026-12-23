import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AlbumFormat, RandomAlbum } from '../domain/random-album.model';
import { RandomAlbumService } from './random-album.service';

describe('RandomAlbumService', () => {
  let service: RandomAlbumService;
  let http: HttpTestingController;

  const album: RandomAlbum = {
    guid: 'album-id',
    format: 'vinyl',
    artist: 'Artist',
    album: 'Album',
    year: 2020,
    photo: 'cover.jpg',
    listenCount: 2,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RandomAlbumService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests a random album and passes the previous identity on a redraw', () => {
    const received = jasmine.createSpy('received');
    service.getRandom().subscribe(received);
    const first = http.expectOne(req => req.url.endsWith('/albums/random'));
    expect(first.request.method).toBe('GET');
    expect(first.request.params.keys()).toEqual([]);
    first.flush(album);
    expect(received).toHaveBeenCalledWith(album);

    service.getRandom(album).subscribe(received);
    const second = http.expectOne(req => req.url.endsWith('/albums/random'));
    expect(second.request.params.get('previousGuid')).toBe(album.guid);
    expect(second.request.params.get('previousFormat')).toBe(album.format);
    second.flush(null, { status: 204, statusText: 'No Content' });
    expect(received).toHaveBeenCalledWith(null);
  });

  const cases: [AlbumFormat, string][] = [
    ['vinyl', 'vinyls'],
    ['cd', 'cds'],
    ['k7', 'cassettes'],
  ];

  for (const [format, route] of cases) {
    it('registers a listen for ' + format + ' using the existing endpoint', () => {
      const selected = { ...album, format };
      const received = jasmine.createSpy('received');
      service.registerListen(selected).subscribe(received);

      const request = http.expectOne(req =>
        req.url.toLowerCase().endsWith('/' + route + '/album-id/listen')
      );
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toBeNull();

      const { format: _, ...dto } = selected;
      request.flush({ ...dto, listenCount: 3 });
      expect(received).toHaveBeenCalledWith({ ...selected, listenCount: 3 });
    });
  }
});
