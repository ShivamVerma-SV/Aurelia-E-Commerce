import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { Api, errorMessage } from '../../core/api';
import { OrderDetails, OrderStatus } from '../../core/models';
import { Toast } from '../../core/toast';
import { CartTotals } from '../../shared/totals';

const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

@Component({
  imports: [CurrencyPipe, DatePipe, TitleCasePipe, RouterLink, CartTotals],
  template: `
    <section class="wrap page">
      <a class="underlined" [routerLink]="admin ? '/admin/orders' : '/orders'">← {{ admin ? 'All orders' : 'Your orders' }}</a>
      @if (loading()) { <p class="loading" role="status">Loading order…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }} <button class="text-button" type="button" (click)="load()">Refresh order</button></p> }
      @if (details(); as result) {
        <header class="page-heading order-heading">
          <div>
            <h1 class="page-title">{{ confirmation ? 'Order placed' : 'Order #' + result.order.id }}</h1>
            <p class="page-intro">
              @if (confirmation) { Order #{{ result.order.id }} · }
              {{ result.order.createdAt | date: 'medium' }}
            </p>
          </div>
          <span class="status" [attr.data-status]="result.order.status">{{ result.order.status | titlecase }}</span>
        </header>
        <div class="split-page">
          <section class="panel stack">
            <h2>Items</h2>
            <ul class="order-items">
              @for (item of result.items; track item.productId) {
                <li><strong>{{ item.name }}</strong><span>{{ item.quantity }} × {{ item.unitPrice | currency: 'INR' }}</span></li>
              }
            </ul>
            <h2>Delivery</h2>
            <address>
              {{ result.address.recipient }}<br>
              {{ result.address.addressLine }}<br>
              {{ result.address.city }}, {{ result.address.state }} {{ result.address.postalCode }}<br>
              {{ result.address.phone }}
            </address>
            @if (admin && transitions().length) {
              <div class="form-actions">
                @for (status of transitions(); track status) {
                  <button class="button" [class.danger]="status === 'CANCELLED'" type="button" [disabled]="busy()" (click)="update(status)">
                    {{ action(status) }}
                  </button>
                }
              </div>
            } @else if (!admin && transitions().includes('CANCELLED')) {
              <div class="form-actions">
                <button class="button danger" type="button" [disabled]="busy()" (click)="cancel()">Cancel order</button>
              </div>
            }
          </section>
          <aside class="panel summary">
            <h2>Payment summary</h2>
            <p class="muted">Cash on delivery</p>
            <app-totals [values]="result.order.totals" />
            @if (confirmation) { <a class="button" routerLink="/shop">Continue shopping</a> }
          </aside>
        </div>
      }
    </section>
  `,
})
export class OrderDetailPage {
  readonly #api = inject(Api);
  readonly #route = inject(ActivatedRoute);
  readonly #toast = inject(Toast);
  readonly admin = this.#route.snapshot.data['admin'] === true;
  readonly confirmation = this.#route.snapshot.data['confirmation'] === true;
  readonly id = Number(this.#route.snapshot.params['id']);
  readonly details = signal<OrderDetails | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly transitions = computed(() => {
    const status = this.details()?.order.status;
    return status ? nextStatuses[status] : [];
  });

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.#api.order(this.id, this.admin).subscribe({
      next: result => { this.details.set(result); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  action(status: OrderStatus): string {
    switch (status) {
      case 'CONFIRMED': return 'Confirm order';
      case 'SHIPPED': return 'Mark shipped';
      case 'DELIVERED': return 'Mark delivered';
      case 'CANCELLED': return 'Cancel order';
      case 'PENDING': return 'Mark pending';
    }
  }

  cancel(): void {
    if (window.confirm('Cancel this order?')) this.mutate(this.#api.cancelOrder(this.id), 'Order cancelled.');
  }

  update(status: OrderStatus): void {
    if (status === 'CANCELLED' && !window.confirm('Cancel this order?')) return;
    this.mutate(this.#api.updateOrder(this.id, status), 'Order updated.');
  }

  private mutate(request: Observable<OrderDetails>, message: string): void {
    this.busy.set(true);
    this.error.set('');
    request.subscribe({
      next: result => { this.details.set(result); this.busy.set(false); this.#toast.show(message); },
      error: error => { this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }
}
