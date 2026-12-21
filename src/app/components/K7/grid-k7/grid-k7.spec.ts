import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CassetteDto } from '../../../domain/cassette.model';
import { AlertService } from '../../../service/alert.service';
import { CassetteService } from '../../../service/cassette.service';
import { GridK7 } from './grid-k7';

const apiUrl = 'https://theband-qv3s.onrender.com/api/cassettes';
const album: CassetteDto = {
  guid: 'k7-1', artist: 'Artist', album: 'Album',
  year: 2020, photo: '', price: 100, listenCount: 0,
};

describe('GridK7', () => {
  let fixture: ComponentFixture<GridK7>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GridK7],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: { showError: jasmine.createSpy('showError') } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GridK7);
    fixture.detectChanges();
    http.expectOne(apiUrl).flush([album, { ...album, guid: 'k7-2' }]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('renders one listening badge per cassette and updates only the clicked one', () => {
    const badges = (fixture.nativeElement as HTMLElement).querySelectorAll('app-listen-badge');
    expect(badges.length).toBe(2);
    badges[0].querySelector('button')!.click();
    fixture.detectChanges();
    const request = http.expectOne(`${apiUrl}/${album.guid}/listen`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush({ ...album, listenCount: 1 });
    fixture.detectChanges();
    expect(badges[0].querySelector('.badge')!.textContent).toContain('1');
    expect(badges[1].querySelector('.badge')!.textContent).toContain('0');
  });

  it('does not increase the listening count on an API error', () => {
    const badge = (fixture.nativeElement as HTMLElement).querySelector('app-listen-badge')!;
    badge.querySelector('button')!.click();
    http.expectOne(`${apiUrl}/${album.guid}/listen`).flush(null, {
      status: 500,
      statusText: 'Server error',
    });
    fixture.detectChanges();
    expect(badge.querySelector('.badge')!.textContent).toContain('0');
    expect(badge.querySelector('[role="alert"]')).not.toBeNull();
    expect(badge.querySelector('button')!.disabled).toBeFalse();
  });

  it('obtains the ranking from the cassette-specific endpoint', () => {
    const service = TestBed.inject(CassetteService);
    const received = jasmine.createSpy('received');
    service.getMostListened().subscribe(received);
    const request = http.expectOne(`${apiUrl}/most-listened`);
    expect(request.request.method).toBe('GET');
    request.flush([{ ...album, listenCount: 9 }]);
    expect(received).toHaveBeenCalledOnceWith([{ ...album, listenCount: 9 }]);
  });
});
