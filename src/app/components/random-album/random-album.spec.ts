import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { RandomAlbum } from '../../domain/random-album.model';
import { RandomAlbumService } from '../../service/random-album.service';
import { RandomAlbumPage } from './random-album';

describe('RandomAlbumPage', () => {
  let fixture: ComponentFixture<RandomAlbumPage>;
  let component: RandomAlbumPage;
  let service: jasmine.SpyObj<RandomAlbumService>;

  const album: RandomAlbum = {
    guid: 'album-id',
    format: 'k7',
    artist: 'Artist',
    album: 'Album',
    year: 2020,
    photo: '',
    listenCount: 1,
  };

  beforeEach(async () => {
    service = jasmine.createSpyObj('RandomAlbumService', ['getRandom', 'registerListen']);
    service.getRandom.and.returnValue(of(album));

    await TestBed.configureTestingModule({
      imports: [RandomAlbumPage],
      providers: [
        provideRouter([]),
        { provide: RandomAlbumService, useValue: service },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RandomAlbumPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the first album and sends its identity on redraw', () => {
    expect(component.album()).toEqual(album);
    expect(component.formatLabel()).toBe('K7');
    const next = { ...album, guid: 'next', format: 'cd' as const };
    service.getRandom.and.returnValue(of(next));

    component.draw();

    expect(service.getRandom).toHaveBeenCalledWith(album);
    expect(component.album()).toEqual(next);
    expect(component.formatLabel()).toBe('CD');
  });

  it('updates only on confirmation and blocks duplicate clicks and redraw while saving', () => {
    const pending = new Subject<RandomAlbum>();
    service.registerListen.and.returnValue(pending);

    component.registerListen();
    component.registerListen();
    component.draw();

    expect(service.registerListen).toHaveBeenCalledOnceWith(album);
    expect(service.getRandom).toHaveBeenCalledTimes(1);
    expect(component.album()?.listenCount).toBe(1);

    pending.next({ ...album, listenCount: 2 });
    pending.complete();

    expect(component.album()?.listenCount).toBe(2);
    expect(component.busy()).toBeFalse();
  });

  it('preserves the count on save failure and supports retry', () => {
    service.registerListen.and.returnValue(throwError(() => new Error('failed')));
    component.registerListen();

    expect(component.saveError()).toBeTrue();
    expect(component.album()?.listenCount).toBe(1);

    service.registerListen.and.returnValue(of({ ...album, listenCount: 2 }));
    component.registerListen();

    expect(component.saveError()).toBeFalse();
    expect(component.album()?.listenCount).toBe(2);
  });

  it('renders an empty collection and does not register a listen', () => {
    service.getRandom.and.returnValue(of(null));
    component.draw();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sua coleção está vazia');
    component.registerListen();
    expect(service.registerListen).not.toHaveBeenCalled();
  });

  it('preserves the previous album on draw error', () => {
    service.getRandom.and.returnValue(throwError(() => new Error('failed')));
    component.draw();

    expect(component.loadError()).toBeTrue();
    expect(component.album()).toEqual(album);
    expect(component.busy()).toBeFalse();
  });
});
