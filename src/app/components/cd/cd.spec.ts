import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CdDto } from '../../domain/cd.model';
import { AlertService } from '../../service/alert.service';
import { Cd } from './cd';
import { CdCreate } from './cd-create/cd-create';
import { CdUpdate } from './cd-update/cd-update';
import { CdService } from '../../service/cd.service';

const apiUrl: string = 'https://theband-qv3s.onrender.com/api/CDs';
const album: CdDto = {
  guid: 'cd-1',
  artist: 'Artista',
  album: 'Álbum',
  year: 2026,
  photo: 'https://example.com/cover.jpg',
  price: 50,
  listenCount: 0,
};

describe('Coleção de CDs', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Cd, CdCreate, CdUpdate],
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

  it('exibe erro de carregamento e permite tentar novamente', () => {
    const fixture = TestBed.createComponent(Cd);
    fixture.detectChanges();
    http.expectOne(apiUrl).flush('Falha', {
      status: 500,
      statusText: 'Server Error',
    });
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Não foi possível carregar os CDs.');
    const retry = element.querySelector<HTMLButtonElement>('.alert button');
    retry!.click();
    http.expectOne(apiUrl).flush([album]);
    fixture.detectChanges();
    expect(element.textContent).toContain('Álbum');
    expect(element.querySelector('.cd-card__case img')).not.toBeNull();
  });

  it('cadastra e edita um CD, atualizando o resumo sem recarregar a lista', () => {
    const create = TestBed.createComponent(CdCreate);
    const service = TestBed.inject(CdService);
    const { guid, listenCount, ...data } = album;
    create.componentInstance.cdForm.setValue(data);
    create.componentInstance.save();
    const post = http.expectOne(apiUrl);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(data);
    post.flush(album);
    expect(service.totalQuantity()).toBe(1);
    expect(service.totalValue()).toBe(50);

    const update = TestBed.createComponent(CdUpdate);
    update.componentRef.setInput('cd', album);
    update.detectChanges();
    update.componentInstance.cdForm.controls.price.setValue(75);
    update.componentInstance.save();
    const put = http.expectOne(`${apiUrl}/${guid}`);
    expect(put.request.method).toBe('PUT');
    put.flush({ ...album, price: 75 });
    expect(service.totalQuantity()).toBe(1);
    expect(service.totalValue()).toBe(75);
  });

  it('incrementa somente o contador do CD selecionado após confirmação da API', () => {
    const fixture = TestBed.createComponent(Cd);
    fixture.detectChanges();
    http.expectOne(apiUrl).flush([album, { ...album, guid: 'cd-2' }]);
    fixture.detectChanges();
    const badges = (fixture.nativeElement as HTMLElement).querySelectorAll('app-listen-badge');
    expect(badges.length).toBe(2);
    badges[0].querySelector('button')!.click();
    fixture.detectChanges();
    const request = http.expectOne(`${apiUrl}/${album.guid}/listen`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    expect(badges[0].querySelector('.badge')!.textContent).toContain('0');
    request.flush({ ...album, listenCount: 1 });
    fixture.detectChanges();
    expect(badges[0].querySelector('.badge')!.textContent).toContain('1');
    expect(badges[1].querySelector('.badge')!.textContent).toContain('0');
  });

  it('consulta o ranking de CDs pela rota específica', () => {
    const service = TestBed.inject(CdService);
    const received = jasmine.createSpy('received');
    service.getMostListened().subscribe(received);
    const request = http.expectOne(`${apiUrl}/most-listened`);
    expect(request.request.method).toBe('GET');
    request.flush([{ ...album, listenCount: 8 }]);
    expect(received).toHaveBeenCalledOnceWith([{ ...album, listenCount: 8 }]);
  });

  it('mantém os dados após falha de exclusão e atualiza os totais após sucesso', () => {
    const service = TestBed.inject(CdService);
    service.get().subscribe();
    http.expectOne(apiUrl).flush([album]);
    service.delete(album.guid).subscribe({ error: () => {} });
    http.expectOne(`${apiUrl}/${album.guid}`).flush('Falha', {
      status: 500,
      statusText: 'Server Error',
    });
    expect(service.cds()).toEqual([album]);

    service.delete(album.guid).subscribe();
    const request = http.expectOne(`${apiUrl}/${album.guid}`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    expect(service.totalQuantity()).toBe(0);
    expect(service.totalValue()).toBe(0);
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

    const fixture = TestBed.createComponent(Cd);
    function renderChanges(): void {
      fixture.detectChanges();
      TestBed.tick();
    }

    renderChanges();
    const albums = Array.from({ length: 25 }, (_, index) => ({
      ...album,
      guid: `cd-${index}`,
      album: `Álbum ${index}`,
      artist: index < 15 ? 'Artista A' : 'Artista B',
    }));
    http.expectOne(apiUrl).flush(albums);
    renderChanges();

    const element: HTMLElement = fixture.nativeElement;
    const cards = () => element.querySelectorAll('app-list-cd article');
    const firstCard = cards()[0];
    expect(cards().length).toBe(10);
    expect(firstCard.parentElement?.classList.contains('row-cols-2')).toBeTrue();
    expect(firstCard.parentElement?.classList.contains('row-cols-lg-3')).toBeTrue();
    expect(element.textContent).not.toContain('Minha discoteca');
    expect(element.querySelector('app-card-cd')).not.toBeNull();
    expect(element.querySelector('#cd-search.form-control')).not.toBeNull();
    expect(element.querySelector('app-header-cd .btn-primary')?.textContent).toContain('Novo CD');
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
    expect(element.querySelector('app-list-cd footer button')).toBeNull();

    const search = element.querySelector<HTMLInputElement>('#cd-search')!;
    search.value = 'Artista A';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(10);

    element.querySelector<HTMLButtonElement>('app-list-cd footer button')!.click();
    renderChanges();
    expect(cards().length).toBe(15);

    search.value = 'Inexistente';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(0);
    expect(element.textContent).toContain('Nenhum CD encontrado');

    search.value = '';
    search.dispatchEvent(new Event('input'));
    renderChanges();
    expect(cards().length).toBe(10);

    const lastObserver = observers[observers.length - 1];
    fixture.destroy();
    expect(lastObserver.disconnect).toHaveBeenCalled();
  });

});
