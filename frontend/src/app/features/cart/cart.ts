import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Api, errorMessage } from '../../core/api';
import { Cart, CartItem } from '../../core/models';
import { Toast } from '../../core/toast';
import { CartTotals } from '../../shared/totals';

@Component({
  imports: [CartTotals, CurrencyPipe, RouterLink],
  template: `
    <section class="wrap page">
      <header class="page-heading">
        <h1 class="page-title">Your bag</h1>
        <a class="underlined" routerLink="/shop">Continue shopping</a>
      </header>
      @if (loading()) { <p class="loading" role="status">Loading your bag…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }} <button class="text-button" type="button" (click)="load()">Refresh bag</button></p> }
      @if (cart(); as bag) {
        @if (bag.items.length) {
          <div class="split-page">
            <section class="stack" aria-label="Bag items">
              @for (item of bag.items; track item.productId) {
                <article class="panel cart-line">
                  <a [routerLink]="['/products', item.productId]" [attr.aria-label]="'View ' + item.name">
                    <img [src]="item.imageUrl" [alt]="item.name" width="96" height="96">
                  </a>
                  <div class="cart-line-info">
                    <h2><a [routerLink]="['/products', item.productId]">{{ item.name }}</a></h2>
                    <p class="muted">{{ item.unitPrice | currency: 'INR' }} each</p>
                    @if (!item.available) { <p class="availability out">{{ item.stock ? 'Available quantity: ' + item.stock : 'Out of stock' }}</p> }
                    <button class="text-button underlined" type="button" [disabled]="busy()"
                        (click)="remove(item.productId)" [attr.aria-label]="'Remove ' + item.name">Remove</button>
                  </div>
                  <label class="field quantity">Quantity
                    <input type="number" min="1" [max]="quantityLimit(item)" [value]="item.quantity" [disabled]="busy() || !item.stock"
                      [attr.aria-label]="'Quantity for ' + item.name" (change)="update(item, $event)">
                  </label>
                  <strong class="cart-line-price">{{ item.amount | currency: 'INR' }}</strong>
                </article>
              }
              <button class="text-button underlined clear-cart" type="button" [disabled]="busy()" (click)="clear()">Clear bag</button>
            </section>
            <aside class="panel summary">
              <h2>Order summary</h2>
              <app-totals [values]="bag.totals" />
              @if (canCheckout(bag) && !busy()) {
                <a class="button" routerLink="/checkout">Checkout <span aria-hidden="true">↗</span></a>
              } @else {
                <button class="button" type="button" disabled>Checkout</button>
                @if (!canCheckout(bag)) { <p class="muted">Adjust or remove unavailable items to check out.</p> }
              }
            </aside>
          </div>
        } @else {
          <div class="panel stack empty-section">
            <p>Your bag is empty.</p>
            <a class="button" routerLink="/shop">Explore the collection</a>
          </div>
        }
      }
    </section>
  `,
})
export class CartPage {
  readonly #api = inject(Api);
  readonly #toast = inject(Toast);
  readonly cart = signal<Cart | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.#api.loadCart().subscribe({
      next: cart => { this.cart.set(cart); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  canCheckout(bag: Cart): boolean { return bag.items.every(item => item.available); }
  quantityLimit(item: CartItem): number { return Math.min(99, item.stock); }

  update(item: CartItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const quantity = input.valueAsNumber;
    if (quantity === item.quantity) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > this.quantityLimit(item)) {
      input.value = String(item.quantity);
      this.error.set(`Enter a quantity from 1 to ${this.quantityLimit(item)}.`);
      return;
    }
    this.mutate(this.#api.updateItem(item.productId, quantity), 'Quantity updated.', () => {
      input.value = String(item.quantity);
    });
  }

  remove(productId: number): void {
    this.mutate(this.#api.removeItem(productId), 'Item removed.');
  }

  clear(): void {
    if (window.confirm('Remove every item from your bag?')) this.mutate(this.#api.clearCart(), 'Bag cleared.');
  }

  private mutate(request: Observable<Cart>, message: string, reset?: () => void): void {
    this.error.set('');
    this.busy.set(true);
    request.subscribe({
      next: cart => { this.cart.set(cart); this.busy.set(false); this.#toast.show(message); },
      error: error => { reset?.(); this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }
}
