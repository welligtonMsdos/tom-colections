import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { VinylDto } from '../domain/vinyl.model';
import { VinylService } from './vinyl.service';

describe('VinylService listening', () => {
  let service: VinylService;
  let http: HttpTestingController;
  const vinyl: VinylDto = {
    guid: 'vinyl-id', artist: 'Artist', album: 'Album',
    year: 2020, photo: '', price: 100, listenCount: 0,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VinylService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('updates only the selected album with the confirmed count', () => {
    const other = { ...vinyl, guid: 'other' };
    service.get().subscribe();
    http.expectOne(req => req.url.endsWith('/api/Vinyls')).flush([vinyl, other]);

    service.registerListen(vinyl.guid).subscribe();
    const request = http.expectOne(req => req.url.endsWith('/vinyl-id/listen'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    expect(service.vinyls()[0].listenCount).toBe(0);

    request.flush({ ...vinyl, listenCount: 1 });
    expect(service.vinyls().map(album => album.listenCount)).toEqual([1, 0]);
  });

  it('leaves the count unchanged on failure', () => {
    service.get().subscribe();
    http.expectOne(req => req.url.endsWith('/api/Vinyls')).flush([vinyl]);

    const failed = jasmine.createSpy('failed');
    service.registerListen(vinyl.guid).subscribe({ error: failed });
    http.expectOne(req => req.url.endsWith('/vinyl-id/listen'))
      .flush(null, { status: 500, statusText: 'Server error' });

    expect(failed).toHaveBeenCalled();
    expect(service.vinyls()[0].listenCount).toBe(0);
  });

  it('reads the top five ranking from the API', () => {
    const result = [{ ...vinyl, listenCount: 8 }];
    const received = jasmine.createSpy('received');
    service.getMostListened().subscribe(received);
    const request = http.expectOne(req => req.url.endsWith('/most-listened'));
    expect(request.request.method).toBe('GET');
    request.flush(result);
    expect(received).toHaveBeenCalledOnceWith(result);
  });
});
