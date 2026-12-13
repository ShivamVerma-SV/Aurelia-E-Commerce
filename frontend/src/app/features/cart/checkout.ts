import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Cart } from '../../core/models';
import { SessionStore } from '../../core/session';
import { CartTotals } from '../../shared/totals';

@Component({
  imports: [CartTotals, CurrencyPipe, ReactiveFormsModule, RouterLink],
  template: `
    <section class="wrap page">
      <header class="page-heading"><h1 class="page-title">Checkout</h1><a class="underlined" routerLink="/cart">Back to your bag</a></header>
      @if (loading()) { <p class="loading" role="status">Loading checkout…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }}</p> }
      @if (cart(); as bag) {
        @if (bag.items.length) {
          <div class="split-page">
            <form class="panel stack" [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <h2>Delivery address</h2>
              <div class="form-grid">
                @for (field of fields; track field.key) {
                  <label class="field" [class.full]="field.key === 'addressLine'">
                    {{ field.label }}
                    <input [formControlName]="field.key" [type]="field.type" [autocomplete]="field.autocomplete"
                        [maxlength]="field.max" required [attr.aria-invalid]="invalid(field.key)">
                    @if (invalid(field.key)) {
                      <small class="invalid">{{ field.message }}</small>
                    }
                  </label>
                }
              </div>
              <h2>Payment</h2>
              <p class="payment-option"><strong>Cash on delivery</strong><span>Pay when your order arrives.</span></p>
              @if (!canPlace()) { <p class="alert" role="alert">Update the unavailable items in your bag before placing the order.</p> }
              <div class="form-actions">
                <button class="button" type="submit" [disabled]="busy() || !canPlace()">
                  {{ busy() ? 'Placing order…' : 'Place order' }}
                </button>
              </div>
            </form>
            <aside class="panel summary">
              <h2>Order summary</h2>
              <ul class="checkout-items">
                @for (item of bag.items; track item.productId) {
                  <li><span>{{ item.name }} × {{ item.quantity }}</span><span>{{ item.amount | currency: 'INR' }}</span></li>
                }
              </ul>
              <app-totals [values]="bag.totals" />
            </aside>
          </div>
        } @else {
          <div class="panel stack empty-section">
            <p>Your bag is empty. If you already placed an order, it will appear in your orders.</p>
            <a class="button" routerLink="/orders">View orders</a>
          </div>
        }
      }
    </section>
  `,
})
export class CheckoutPage {
  readonly #api = inject(Api);
  readonly #router = inject(Router);
  readonly #session = inject(SessionStore);
  readonly #key = `aurelia.checkout.${this.#session.user()?.id}`;
  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    recipient: [this.#session.user()?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9][0-9 ()-]{7,18}[0-9]$/)]],
    addressLine: ['', [Validators.required, Validators.maxLength(200)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    state: ['', [Validators.required, Validators.maxLength(100)]],
    postalCode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
  });
  readonly fields = [
    { key: 'recipient', label: 'Full name', type: 'text', autocomplete: 'name', max: 100, message: 'Enter the recipient name.' },
    { key: 'phone', label: 'Phone', type: 'tel', autocomplete: 'tel', max: 20, message: 'Enter a valid phone number.' },
    { key: 'addressLine', label: 'Street address', type: 'text', autocomplete: 'street-address', max: 200, message: 'Enter the street address.' },
    { key: 'city', label: 'City', type: 'text', autocomplete: 'address-level2', max: 100, message: 'Enter the city.' },
    { key: 'state', label: 'State', type: 'text', autocomplete: 'address-level1', max: 100, message: 'Enter the state.' },
    { key: 'postalCode', label: 'PIN code', type: 'text', autocomplete: 'postal-code', max: 6, message: 'Enter a 6-digit PIN code.' },
  ] as const;

  constructor() {
    this.#api.loadCart().subscribe({
      next: cart => { this.cart.set(cart); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  invalid(key: keyof typeof this.form.controls): boolean {
    return this.form.controls[key].touched && this.form.controls[key].invalid;
  }

  canPlace(): boolean {
    const items = this.cart()?.items;
    return !!items?.length && items.every(item => item.available);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.busy() || !this.canPlace()) return;
    this.busy.set(true);
    this.error.set('');
    const requestKey = sessionStorage.getItem(this.#key) ?? crypto.randomUUID();
    sessionStorage.setItem(this.#key, requestKey);
    this.#api.checkout(this.form.getRawValue(), requestKey).subscribe({
      next: details => {
        sessionStorage.removeItem(this.#key);
        void this.#router.navigate(['/orders', details.order.id, 'confirmation']);
      },
      error: error => { this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }
}
