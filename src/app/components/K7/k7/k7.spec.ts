import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CassetteDto } from '../../../domain/cassette.model';
import { AlertService } from '../../../service/alert.service';
import { K7 } from './k7';

const apiUrl = 'https://theband-qv3s.onrender.com/api/cassettes';
const album: CassetteDto = {
  guid: 'k7-1',
  artist: 'Artista',
  album: 'Álbum',
  year: 2020,
  photo: '',
  price: 50,
  listenCount: 0,
};

describe('Coleção de K7s', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [K7],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AlertService,
          useValue: {
            showSuccess: jasmine.createSpy('showSuccess'),
            showError: jasmine.createSpy('showError'),
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('exibe erro, permite tentar novamente e abre o cadastro pelo cabeçalho', () => {
    const fixture = TestBed.createComponent(K7);
    fixture.detectChanges();
    http.expectOne(apiUrl).flush(null, {
      status: 500,
      statusText: 'Server error',
    });
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Não foi possível carregar as fitas.');

    element.querySelector<HTMLButtonElement>('.alert button')!.click();
    http.expectOne(apiUrl).flush([album]);
    fixture.detectChanges();
    expect(element.querySelector('article')).not.toBeNull();

    element.querySelector<HTMLButtonElement>('app-header-k7 .btn-primary')!.click();
    fixture.detectChanges();
    expect(element.querySelector('app-header-k7 app-cassette-create')).not.toBeNull();
    expect(element.querySelector('app-grid-k7 app-cassette-create')).toBeNull();
  });
  it('exibe dez itens por vez, acrescenta os próximos e reinicia a busca', () => {
    const callbacks: IntersectionObserverCallback[] = [];
    const observers: jasmine.SpyObj<IntersectionObserver>[] = [];
    spyOn(window, 'IntersectionObserver').and.callFake(callback => {
      callbacks.push(callback);
      const observer = jasmine.createSpyObj<IntersectionObserver>(
        'IntersectionObserver',
        ['observe', 'disconnect']
      );
      observers.push(observer);
      return observer;
    });

    const fixture = TestBed.createComponent(K7);
    function renderChanges(): void {
      fixture.detectChanges();
      TestBed.tick();
    }

    renderChanges();
    const albums = Array.from({ length: 25 }, (_, index) => ({
      ...album,
      guid: `k7-${index}`,
      album: `Álbum ${index}`,
      artist: index < 15 ? 'Artista A' : 'Artista B',
    }));
    http.expectOne(apiUrl).flush(albums);
    renderChanges();

    const element: HTMLElement = fixture.nativeElement;
    const cards = () => element.querySelectorAll('app-grid-k7 article');
    const firstCard = cards()[0];
    expect(cards().length).toBe(10);
    expect(firstCard.parentElement?.classList.contains('row-cols-2')).toBeTrue();
    expect(firstCard.parentElement?.classList.contains('row-cols-lg-3')).toBeTrue();
    expect(element.textContent).not.toContain('Minha fitaoteca');
    expect(element.querySelector('app-card-k7')).not.toBeNull();
    expect(element.querySelector('#k7-search.form-control')).not.toBeNull();
    expect(element.querySelector('app-header-k7 .btn-primary')?.textContent).toContain('Nova fita');
    expect(observers[0].observe).toHaveBeenCalled();

    function intersect(): void {
      const index = callbacks.length - 1;
      callbacks[index](
        [{ isIntersecting: true } as IntersectionObserverEntry],
        observers[index]
      );
      renderChanges();
    }

    intersect();
    expect(cards().length).toBe(20);
    expect(cards()[0]).toBe(firstCard);
    expect(observers[0].disconnect).toHaveBeenCalled();

    intersect();
    expect(cards().length).toBe(25);
    expect(element.querySelector('app-grid-k7 footer button')).toBeNull();

    const search = element.querySelector<HTMLInputElement>('#k7-search')!;
    search.value = 'Artista A';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(10);

    element.querySelector<HTMLButtonElement>('app-grid-k7 footer button')!.click();
    renderChanges();
    expect(cards().length).toBe(15);

    search.value = 'Inexistente';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(0);
    expect(element.textContent).toContain('Nenhuma fita encontrada');

    search.value = '';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(10);

    const lastObserver = observers[observers.length - 1];
    fixture.destroy();
    expect(lastObserver.disconnect).toHaveBeenCalled();
  });

});
