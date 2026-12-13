import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Dashboard } from '../../core/models';

@Component({
  imports: [CurrencyPipe, DecimalPipe, RouterLink],
  template: `
    <section class="wrap page">
      <header class="page-heading"><div><h1 class="page-title">Store overview</h1><p class="page-intro">Manage the Aurelia catalogue, inventory, and orders.</p></div></header>
      <nav class="admin-nav" aria-label="Administration">
        <a class="button secondary" routerLink="/admin/products">Products</a>
        <a class="button secondary" routerLink="/admin/categories">Categories</a>
        <a class="button secondary" routerLink="/admin/inventory">Inventory</a>
        <a class="button secondary" routerLink="/admin/orders">Orders</a>
      </nav>
      @if (loading()) { <p class="loading" role="status">Loading dashboard…</p> }
      @else if (error()) { <p class="alert" role="alert">{{ error() }} <button class="text-button" type="button" (click)="load()">Retry</button></p> }
      @else if (metrics(); as stats) {
        <dl class="metrics">
          <div><dt>Total orders</dt><dd>{{ stats.totalOrders | number }}</dd></div>
          <div><dt>Total revenue</dt><dd>{{ stats.totalRevenue | currency: 'INR' }}</dd><small>Delivered orders</small></div>
          <div><dt>Total customers</dt><dd>{{ stats.totalCustomers | number }}</dd></div>
          <div><dt>Total products</dt><dd>{{ stats.totalProducts | number }}</dd></div>
          <div><dt>Pending orders</dt><dd>{{ stats.pendingOrders | number }}</dd></div>
          <div><dt>Low-stock products</dt><dd>{{ stats.lowStockProducts | number }}</dd><small>Active products with five units or fewer</small></div>
        </dl>
      }
    </section>
  `,
})
export class AdminDashboard {
  readonly #api = inject(Api);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly metrics = signal<Dashboard | null>(null);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.#api.dashboard().subscribe({
      next: metrics => { this.metrics.set(metrics); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }
}
