import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Product } from '../../core/models';
import { SessionStore } from '../../core/session';
import { Toast } from '../../core/toast';

@Component({
  imports: [CurrencyPipe, RouterLink, ReactiveFormsModule],
  template: `
    <section class="wrap page">
      <a class="underlined" routerLink="/shop">← Shop</a>
      @if (loading()) { <p class="loading" role="status">Loading product…</p> }
      @else if (error()) { <p class="alert" role="alert">{{ error() }} <button type="button" class="text-button" (click)="load()">Retry</button></p> }
      @else if (product(); as item) {
        <div class="detail-grid">
          <img [src]="item.imageUrl" [alt]="item.name" width="720" height="720">
          <div class="detail-copy stack">
            <a class="eyebrow" routerLink="/shop" [queryParams]="{ category: item.category.id }">{{ item.category.name }}</a>
            <h1 class="page-title">{{ item.name }}</h1>
            <p class="detail-price">{{ item.price | currency: 'INR' }}</p>
            <p class="muted">{{ item.description }}</p>
            <p class="availability" [class.out]="item.stock === 0">{{ item.stock ? item.stock + ' in stock' : 'Out of stock' }}</p>
            @if (session.user()?.role !== 'ADMIN') {
              <form class="form-actions" [formGroup]="form" (ngSubmit)="add(item)">
                <label class="field quantity">Quantity <input type="number" min="1" [max]="max(item.stock)" formControlName="quantity"></label>
                <button class="button" type="submit" [disabled]="busy() || !item.stock">{{ busy() ? 'Adding…' : 'Add to bag' }}</button>
              </form>
            }
            @if (cartError()) { <p class="alert" role="alert">{{ cartError() }}</p> }
          </div>
        </div>
      }
    </section>
  `,
})
export class ProductDetail {
  readonly #api = inject(Api);
  readonly #route = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #toast = inject(Toast);
  readonly session = inject(SessionStore);
  readonly form = inject(FormBuilder).nonNullable.group({ quantity: [1, [Validators.required, Validators.min(1)]] });
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly cartError = signal('');

  constructor() { this.load(); }

  max(stock: number): number { return Math.min(99, stock); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.#api.product(Number(this.#route.snapshot.params['id'])).subscribe({
      next: product => { this.product.set(product); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  add(product: Product): void {
    if (!this.session.user()) {
      void this.#router.navigate(['/login'], { queryParams: { next: this.#router.url } });
      return;
    }
    this.cartError.set('');
    const { quantity } = this.form.getRawValue();
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > this.max(product.stock)) {
      this.cartError.set(`Enter a quantity from 1 to ${this.max(product.stock)}.`);
      return;
    }
    this.busy.set(true);
    this.#api.addItem(product.id, quantity).subscribe({
      next: () => { this.busy.set(false); this.#toast.show('Added to your bag.'); },
      error: error => { this.busy.set(false); this.cartError.set(errorMessage(error)); },
    });
  }
}
