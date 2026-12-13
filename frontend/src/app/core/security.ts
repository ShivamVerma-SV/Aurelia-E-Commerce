import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE } from './api';
import { SessionStore } from './session';

export const authorizationInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionStore);
  const token = session.token();
  if (!token || !request.url.startsWith(`${API_BASE}/`) ||
      request.url === `${API_BASE}/auth/login` || request.url === `${API_BASE}/auth/register`) return next(request);

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError(error => {
      if (error instanceof HttpErrorResponse && error.status === 401 && session.token() === token) session.set(null);
      return throwError(() => error);
    }),
  );
};

export const customerGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const user = inject(SessionStore).user();
  if (!user) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
  return user.role === 'CUSTOMER' ? true : router.createUrlTree(['/admin']);
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const user = inject(SessionStore).user();
  if (!user) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
  return user.role === 'ADMIN' ? true : router.createUrlTree(['/shop']);
};
