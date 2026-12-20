import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VinylDto } from '../../../domain/vinyl.model';
import { AlertService } from '../../../service/alert.service';
import { ListVinyl } from './list-vinyl';

describe('ListVinyl', () => {
  let fixture: ComponentFixture<ListVinyl>;
  let http: HttpTestingController;
  const record: VinylDto = {
    guid: 'record', artist: 'Artist', album: 'Album',
    year: 2020, photo: '', price: 100, listenCount: 0,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListVinyl],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AlertService, useValue: { showError: jasmine.createSpy('showError') } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ListVinyl);
    fixture.detectChanges();
    http.expectOne(req => req.url.endsWith('/api/Vinyls'))
      .flush([record, { ...record, guid: 'other', album: 'Other Album' }]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('creates the list with one listening badge per album', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-vinyl-listen-badge').length).toBe(2);
  });

  it('increments the clicked badge after the API confirms the new count', () => {
    const badges = (fixture.nativeElement as HTMLElement).querySelectorAll('app-vinyl-listen-badge');
    badges[0].querySelector('button')!.click();
    fixture.detectChanges();
    const request = http.expectOne(req => req.url.endsWith('/record/listen'));
    expect(request.request.method).toBe('POST');
    request.flush({ ...record, listenCount: 1 });
    fixture.detectChanges();
    expect(badges[0].querySelector('.badge')!.textContent?.trim()).toContain('1');
    expect(badges[1].querySelector('.badge')!.textContent?.trim()).toContain('0');
  });
});
