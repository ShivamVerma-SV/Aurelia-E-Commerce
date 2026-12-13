import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AuthPage } from './auth';

describe('Registration form', () => {
  it('blocks submission with an invalid email and short password', async () => {
    TestBed.configureTestingModule({
      imports: [AuthPage],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { register: true }, queryParamMap: convertToParamMap({}) } } },
      ],
    });
    const fixture = TestBed.createComponent(AuthPage);
    fixture.componentInstance.form.setValue({ name: 'Demo', email: 'invalid', password: 'tiny' });
    fixture.componentInstance.submit();
    await fixture.whenStable();
    const view = fixture.nativeElement as HTMLElement;
    expect(view.textContent).toContain('Enter a valid email address.');
    expect(view.textContent).toContain('Use at least 8 characters.');
    TestBed.inject(HttpTestingController).expectNone('/api/v1/auth/register');
  });
});
