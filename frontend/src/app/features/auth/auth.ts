import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Toast } from '../../core/toast';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="narrow page">
      <header class="page-heading">
        <div>
          <h1 class="page-title">{{ register ? 'Create an account' : 'Sign in' }}</h1>
          <p class="page-intro">{{ register ? 'Create an account to shop and track orders.' : 'Open your bag and check on your orders.' }}</p>
        </div>
      </header>
      <form class="panel stack" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        @if (register) {
          <label class="field"><span id="auth-name-label">Name</span>
            <input formControlName="name" aria-labelledby="auth-name-label" [attr.aria-describedby]="invalid('name') ? 'auth-name-error' : null" autocomplete="name" maxlength="100" required [attr.aria-invalid]="invalid('name')">
            @if (invalid('name')) { <small class="invalid" id="auth-name-error">Enter your name.</small> }
          </label>
        }
        <label class="field"><span id="auth-email-label">Email</span>
          <input type="email" formControlName="email" aria-labelledby="auth-email-label" [attr.aria-describedby]="invalid('email') ? 'auth-email-error' : null" autocomplete="email" required [attr.aria-invalid]="invalid('email')">
          @if (invalid('email')) { <small class="invalid" id="auth-email-error">Enter a valid email address.</small> }
        </label>
        <label class="field"><span id="auth-password-label">Password</span>
          <input type="password" formControlName="password" aria-labelledby="auth-password-label" [attr.aria-describedby]="invalid('password') ? 'auth-password-error' : null" [autocomplete]="register ? 'new-password' : 'current-password'"
              maxlength="72" required [attr.aria-invalid]="invalid('password')">
          @if (invalid('password')) { <small class="invalid" id="auth-password-error">{{ register ? 'Use at least 8 characters.' : 'Enter your password.' }}</small> }
          @else if (register) { <small>At least 8 characters.</small> }
        </label>
        @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
        <button class="button" type="submit" [disabled]="loading()">{{ loading() ? 'Please wait…' : register ? 'Create account' : 'Sign in' }}</button>
      </form>
      <p class="page-intro">
        {{ register ? 'Already have an account?' : 'New to Aurelia?' }}
        <a class="underlined" [routerLink]="register ? '/login' : '/register'" queryParamsHandling="preserve">{{ register ? 'Sign in' : 'Create an account' }}</a>
      </p>
    </section>
  `,
})
export class AuthPage {
  readonly #route = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #api = inject(Api);
  readonly #toast = inject(Toast);

  readonly register = this.#route.snapshot.data['register'] === true;
  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', this.register ? [Validators.required, Validators.maxLength(100)] : []],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.maxLength(72), ...(this.register ? [Validators.minLength(8)] : [])]],
  });

  invalid(field: keyof typeof this.form.controls): boolean {
    return this.form.controls[field].touched && this.form.controls[field].invalid;
  }

  submit(): void {
    if (this.loading()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    const values = this.form.getRawValue();
    const request = this.register ? this.#api.register(values) :
      this.#api.signIn({ email: values.email, password: values.password });
    request.subscribe({
      next: session => {
        this.#api.acceptSession(session);
        this.#toast.show(this.register ? 'Your Aurelia account is ready.' : 'Signed in.');
        const target = this.#route.snapshot.queryParamMap.get('next');
        const validTarget = target?.startsWith('/') && !target.startsWith('//') && !target.includes('\\');
        void this.#router.navigateByUrl(validTarget && target ? target : session.user.role === 'ADMIN' ? '/admin' : '/shop');
      },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }
}
