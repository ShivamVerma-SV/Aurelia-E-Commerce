import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Listing, Product } from '../../core/models';
import { Toast } from '../../core/toast';
import { Pager } from '../../shared/pager';

@Component({
  imports: [CurrencyPipe, RouterLink, FormsModule, ReactiveFormsModule, Pager],
  template: `
    <section class="wrap page">
      <header class="page-heading">
        <div>
          <a class="underlined" routerLink="/admin">← Admin overview</a>
          <h1 class="page-title spaced-title">{{ inventory ? 'Inventory' : 'Products' }}</h1>
          @if (inventory) { <p class="page-intro">Stock counts below six are flagged for active products.</p> }
        </div>
        <a class="button" routerLink="/admin/products/new">Add product</a>
      </header>
      <form class="form-actions admin-search" (ngSubmit)="applySearch()">
        <label class="field">Search products <input type="search" maxlength="150" [formControl]="q"></label>
        <button type="submit" class="button secondary">Search</button>
      </form>
      @if (loading()) { <p class="loading" role="status">Loading products…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }} <button type="button" class="text-button" (click)="load(page)">Refresh</button></p> }
      @if (listing(); as result) {
        @if (result.items.length) {
          <div class="table-scroll">
            <table>
              <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Price</th>
                <th scope="col">Stock</th><th scope="col">Visibility</th><th scope="col">Actions</th></tr></thead>
              <tbody>
                @for (product of result.items; track product.id) {
                  <tr>
                    <td><strong>{{ product.name }}</strong></td>
                    <td>{{ product.category.name }}</td>
                    <td>{{ product.price | currency: 'INR' }}</td>
                    <td>{{ product.stock }}
                      @if (product.active && product.stock <= 5) { <span class="status" data-status="PENDING">{{ product.stock ? 'Low' : 'Out of stock' }}</span> }
                    </td>
                    <td>{{ product.active ? 'Visible' : 'Inactive' }}</td>
                    <td><div class="row-actions">
                      <a class="underlined" [routerLink]="['/admin/products', product.id]" [queryParams]="inventory ? { from: 'inventory' } : null">Edit</a>
                      @if (product.active) {
                        <button class="text-button danger-text" type="button" [disabled]="busy() !== null" (click)="deactivate(product)">Deactivate</button>
                      }
                    </div></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pager [page]="result.page" [pages]="result.totalPages" (change)="load($event)" />
        } @else { <p class="empty">No products match your search.</p> }
      }
    </section>
  `,
})
export class AdminProductsPage {
  readonly #api = inject(Api);
  readonly #toast = inject(Toast);
  readonly inventory = inject(ActivatedRoute).snapshot.data['inventory'] === true;
  readonly q = new FormControl('', { nonNullable: true });
  readonly listing = signal<Listing<Product> | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busy = signal<number | null>(null);
  page = 0;
  private query = '';
  private loadId = 0;

  constructor() { this.load(0); }

  applySearch(): void {
    this.query = this.q.value.trim();
    this.load(0);
  }

  load(page: number): void {
    const loadId = ++this.loadId;
    this.page = page;
    this.loading.set(true);
    this.error.set('');
    this.#api.products({ q: this.query, sort: this.inventory ? 'stock' : 'name', page, size: 20 }, true).subscribe({
      next: listing => {
        if (this.loadId !== loadId) return;
        this.listing.set(listing);
        this.loading.set(false);
      },
      error: error => {
        if (this.loadId !== loadId) return;
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  deactivate(product: Product): void {
    if (!window.confirm(`Deactivate ${product.name} and hide it from the shop?`)) return;
    this.busy.set(product.id);
    this.error.set('');
    this.#api.deactivateProduct(product.id).subscribe({
      next: () => {
        this.busy.set(null);
        this.#toast.show('Product deactivated.');
        this.load(this.page);
      },
      error: error => { this.busy.set(null); this.error.set(errorMessage(error)); },
    });
  }
}
