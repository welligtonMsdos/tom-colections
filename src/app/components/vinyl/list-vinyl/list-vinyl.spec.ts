import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VinylDto } from '../../../domain/vinyl.model';
import { AlertService } from '../../../service/alert.service';
import { ListVinyl } from './list-vinyl';
import { VinylService } from '../../../service/vinyl.service';

describe('ListVinyl', () => {
  let fixture: ComponentFixture<ListVinyl>;
  let http: HttpTestingController;
  let callbacks: IntersectionObserverCallback[];
  let observers: jasmine.SpyObj<IntersectionObserver>[];
  const record: VinylDto = {
    guid: 'record', artist: 'Artist', album: 'Album',
    year: 2020, photo: '', price: 100, listenCount: 0,
  };

  beforeEach(async () => {
    callbacks = [];
    observers = [];
    spyOn(window, 'IntersectionObserver').and.callFake(callback => {
      callbacks.push(callback);
      const observer = jasmine.createSpyObj<IntersectionObserver>(
        'IntersectionObserver',
        ['observe', 'disconnect']
      );
      observers.push(observer);
      return observer;
    });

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
    renderChanges();
    http.expectOne(req => req.url.endsWith('/api/Vinyls'))
      .flush([record, { ...record, guid: 'other', album: 'Other Album' }]);
    renderChanges();
  });

  afterEach(() => http.verify());

  function renderChanges(): void {
    fixture.detectChanges();
    TestBed.tick();
  }

  function renderCollection(size: number): void {
    const records = Array.from({ length: size }, (_, index) => ({
      ...record,
      guid: `record-${index}`,
      artist: index < 15 ? 'Matched Artist' : 'Other Artist',
      album: `Album ${index}`,
    }));

    TestBed.inject(VinylService).get().subscribe();
    http.expectOne(req => req.url.endsWith('/api/Vinyls')).flush(records);
    renderChanges();
  }

  function cards(): NodeListOf<HTMLElement> {
    return (fixture.nativeElement as HTMLElement).querySelectorAll('article');
  }

  function intersect(visible: boolean = true): void {
    const index = callbacks.length - 1;
    callbacks[index](
      [{ isIntersecting: visible } as IntersectionObserverEntry],
      observers[index]
    );
    renderChanges();
  }

  it('starts with ten cards and two responsive columns on mobile', () => {
    renderCollection(25);

    expect(cards().length).toBe(10);
    expect(cards()[0].parentElement?.classList.contains('row-cols-2')).toBeTrue();
    expect(cards()[0].parentElement?.classList.contains('row-cols-lg-3')).toBeTrue();
    expect(observers[0].observe).toHaveBeenCalled();
  });

  it('appends ten cards per intersection and stops at the last partial batch', () => {
    renderCollection(25);
    const firstCard = cards()[0];
    const initialCallback = callbacks[0];

    intersect(false);
    expect(cards().length).toBe(10);

    intersect();
    expect(cards().length).toBe(20);
    expect(cards()[0]).toBe(firstCard);
    expect(observers[0].disconnect).toHaveBeenCalled();

    initialCallback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      observers[0]
    );
    renderChanges();
    expect(cards().length).toBe(20);

    intersect();
    expect(cards().length).toBe(25);
    expect(fixture.componentInstance.hasMoreVinyls()).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).querySelector('footer button')).toBeNull();
    fixture.componentInstance.loadMore();
    expect(fixture.componentInstance.visibleVinyls().length).toBe(25);
  });

  it('resets to ten matching records whenever the search changes', () => {
    renderCollection(25);
    intersect();
    expect(cards().length).toBe(20);

    const search = TestBed.inject(VinylService).searchTerm;
    search.set('Matched Artist');
    renderChanges();
    expect(cards().length).toBe(10);

    intersect();
    expect(cards().length).toBe(15);

    search.set('Not in collection');
    renderChanges();
    expect(cards().length).toBe(0);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nenhum LP encontrado');

    search.set('');
    renderChanges();
    expect(cards().length).toBe(10);
  });

  it('supports the manual load-more button and disconnects on destruction', () => {
    renderCollection(25);

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('footer button')!.click();
    renderChanges();
    expect(cards().length).toBe(20);

    const currentObserver = observers[observers.length - 1];
    fixture.destroy();
    expect(currentObserver.disconnect).toHaveBeenCalled();
  });

  it('creates the list with one listening badge per album', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-listen-badge').length).toBe(2);
  });

  it('increments the clicked badge after the API confirms the new count', () => {
    const badges = (fixture.nativeElement as HTMLElement).querySelectorAll('app-listen-badge');
    badges[0].querySelector('button')!.click();
    renderChanges();
    const request = http.expectOne(req => req.url.endsWith('/record/listen'));
    expect(request.request.method).toBe('POST');
    request.flush({ ...record, listenCount: 1 });
    renderChanges();
    expect(badges[0].querySelector('.badge')!.textContent?.trim()).toContain('1');
    expect(badges[1].querySelector('.badge')!.textContent?.trim()).toContain('0');
  });
});
