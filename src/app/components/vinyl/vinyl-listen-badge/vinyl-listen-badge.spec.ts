import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { VinylDto } from '../../../domain/vinyl.model';
import { VinylService } from '../../../service/vinyl.service';
import { VinylListenBadge } from './vinyl-listen-badge';

describe('VinylListenBadge', () => {
  let fixture: ComponentFixture<VinylListenBadge>;
  let registerListen: jasmine.Spy;
  const vinyl: VinylDto = {
    guid: 'record', artist: 'Artist', album: 'Album',
    year: 2020, photo: '', price: 100, listenCount: 1,
  };

  beforeEach(() => {
    registerListen = jasmine.createSpy('registerListen');
    TestBed.configureTestingModule({
      imports: [VinylListenBadge],
      providers: [{ provide: VinylService, useValue: { registerListen } }],
    });
    fixture = TestBed.createComponent(VinylListenBadge);
    fixture.componentRef.setInput('guid', vinyl.guid);
    fixture.componentRef.setInput('listenCount', 0);
    fixture.detectChanges();
  });

  it('submits one request and prevents additional clicks while saving', () => {
    const pending = new Subject<VinylDto>();
    registerListen.and.returnValue(pending);
    const registered = jasmine.createSpy('registered');
    fixture.componentInstance.listenRegistered.subscribe(registered);
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;

    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBeTrue();
    fixture.componentInstance.registerListen();
    expect(registerListen).toHaveBeenCalledOnceWith(vinyl.guid);

    pending.next(vinyl);
    pending.complete();
    fixture.detectChanges();
    expect(registered).toHaveBeenCalledOnceWith(vinyl);
    expect(button.disabled).toBeFalse();
  });

  it('shows an error and allows another attempt without increasing the count', () => {
    registerListen.and.returnValue(throwError(() => new Error('offline')));
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    button.click();
    fixture.detectChanges();
    expect(button.disabled).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
    expect(fixture.componentInstance.listenCount()).toBe(0);
  });
});
