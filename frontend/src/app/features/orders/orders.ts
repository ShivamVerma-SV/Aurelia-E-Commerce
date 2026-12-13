import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Listing, OrderStatus, OrderSummary } from '../../core/models';
import { Pager } from '../../shared/pager';

@Component({
  imports: [CurrencyPipe, DatePipe, TitleCasePipe, RouterLink, Pager],
  template: `
    <section class="wrap page">
      <header class="page-heading"><h1 class="page-title">{{ admin ? 'Orders' : 'Your orders' }}</h1>
        @if (admin) { <a class="underlined" routerLink="/admin">Admin overview</a> }
        @else { <a class="underlined" routerLink="/shop">Continue shopping</a> }
      </header>
      @if (admin) {
        <label class="field order-filter">Order status
          <select (change)="filter($event)">
            <option value="">All statuses</option>
            @for (state of states; track state) { <option [value]="state">{{ state | titlecase }}</option> }
          </select>
        </label>
      }
      @if (loading()) { <p class="loading" role="status">Loading orders…</p> }
      @else if (error()) { <p class="alert" role="alert">{{ error() }} <button class="text-button" type="button" (click)="load(page)">Retry</button></p> }
      @else if (listing(); as result) {
        @if (result.items.length) {
          <div class="table-scroll">
            <table>
              <thead><tr><th scope="col">Order</th>@if (admin) { <th scope="col">Customer</th> }
                <th scope="col">Placed</th><th scope="col">Status</th><th scope="col">Total</th><th scope="col">Details</th></tr></thead>
              <tbody>
                @for (order of result.items; track order.id) {
                  <tr>
                    <td><strong>#{{ order.id }}</strong></td>
                    @if (admin) { <td>{{ order.customerName }}</td> }
                    <td>{{ order.createdAt | date: 'mediumDate' }}</td>
                    <td><span class="status" [attr.data-status]="order.status">{{ order.status | titlecase }}</span></td>
                    <td>{{ order.totals.total | currency: 'INR' }}</td>
                    <td><a class="underlined" [routerLink]="[admin ? '/admin/orders' : '/orders', order.id]" [attr.aria-label]="'View order ' + order.id">View order</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="result.page" [pages]="result.totalPages" (change)="load($event)" />
        } @else { <p class="empty">{{ admin ? 'No orders match the current filter.' : 'You haven’t placed an order yet.' }}</p> }
      }
    </section>
  `,
})
export class OrdersPage {
  readonly #api = inject(Api);
  readonly admin = inject(ActivatedRoute).snapshot.data['admin'] === true;
  readonly listing = signal<Listing<OrderSummary> | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly states: OrderStatus[] = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  page = 0;
  private status: OrderStatus | '' = '';
  private loadId = 0;

  constructor() { this.load(0); }

  filter(event: Event): void {
    this.status = (event.target as HTMLSelectElement).value as OrderStatus | '';
    this.load(0);
  }

  load(page: number): void {
    const loadId = ++this.loadId;
    this.page = page;
    this.loading.set(true);
    this.error.set('');
    this.#api.orders(page, this.status, this.admin).subscribe({
      next: result => {
        if (this.loadId !== loadId) return;
        this.listing.set(result);
        this.loading.set(false);
      },
      error: error => {
        if (this.loadId !== loadId) return;
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }
}
