import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { RoleGuard } from '../../RoleGuard';
import { LoginService } from '../../service/login.service';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;
  const currentUser = signal<{ name: string } | null>({ name: 'Colecionador' });

  beforeEach(async () => {
    currentUser.set({ name: 'Colecionador' });
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        provideRouter([]),
        { provide: LoginService, useValue: { currentUser } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('offers an artist search card and preserves the existing shortcuts', () => {
    const paths = [
      '/vinyl', '/cd', '/k7', '/concerts', '/random-album',
      '/vinyl-carousel', '/artist-albums',
    ];

    for (const path of paths) {
      expect(fixture.nativeElement.querySelector('a[href="' + path + '"]')).toBeTruthy();
    }

    expect(
      fixture.nativeElement.querySelector('a[href="/artist-albums"]').textContent,
    ).toContain('Artistas');

    const route = routes.find(item => item.path === 'artist-albums');
    expect(route?.canActivate).toContain(RoleGuard);
    expect(route?.data?.['role']).toEqual(['Admin', 'User']);
  });

  it('does not show the artist search shortcut to unauthenticated visitors', () => {
    currentUser.set(null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/artist-albums"]')).toBeNull();
  });
});
