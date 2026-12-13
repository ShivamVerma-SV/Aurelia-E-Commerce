import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { adminGuard, authorizationInterceptor, customerGuard } from './security';
import { SessionStore } from './session';

describe('Authorization', () => {
  let session: SessionStore;
  let http: HttpClient;
  let testing: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authorizationInterceptor])), provideHttpClientTesting()],
    });
    session = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpClient);
    testing = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    testing.verify();
    sessionStorage.clear();
  });

  it('attaches a bearer token to the app API and clears a rejected session', () => {
    session.set({ token: 'test-token', user: { id: 1, name: 'Customer', email: 'qa@example.test', role: 'CUSTOMER' } });
    http.get('/api/v1/cart').subscribe({ error: error => expect(error.status).toBe(401) });
    const request = testing.expectOne('/api/v1/cart');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(session.user()).toBeNull();
  });

  it('leaves sign-in and external URLs without an authorization header', () => {
    session.set({ token: 'test-token', user: { id: 1, name: 'Customer', email: 'qa@example.test', role: 'CUSTOMER' } });
    for (const url of ['/api/v1/auth/login', 'https://example.test/api/v1/cart']) {
      http.get(url).subscribe();
      const request = testing.expectOne(url);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({});
    }
  });

  it('preserves guest destinations and checks roles on protected routes', () => {
    const destination = { url: '/admin' } as RouterStateSnapshot;
    const snapshot = {} as ActivatedRouteSnapshot;
    const invoke = (guard: typeof adminGuard) => TestBed.runInInjectionContext(() => guard(snapshot, destination));
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(invoke(adminGuard) as UrlTree)).toBe('/login?next=%2Fadmin');

    session.set({ token: 'customer-token', user: { id: 1, name: 'Customer', email: 'qa@example.test', role: 'CUSTOMER' } });
    expect(invoke(customerGuard)).toBe(true);
    expect(router.serializeUrl(invoke(adminGuard) as UrlTree)).toBe('/shop');

    session.set({ token: 'admin-token', user: { id: 2, name: 'Admin', email: 'admin@example.test', role: 'ADMIN' } });
    expect(invoke(adminGuard)).toBe(true);
    expect(router.serializeUrl(invoke(customerGuard) as UrlTree)).toBe('/admin');
  });
});
