import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { Api, errorMessage } from '../../core/api';
import { Category } from '../../core/models';
import { Toast } from '../../core/toast';

@Component({
  imports: [RouterLink, ReactiveFormsModule],
  template: `
    <section class="wrap page">
      <header class="page-heading">
        <div><a class="underlined" [routerLink]="destination">← {{ destination === '/admin/inventory' ? 'Inventory' : 'Products' }}</a>
          <h1 class="page-title spaced-title">{{ id ? 'Edit product' : 'Add product' }}</h1>
        </div>
      </header>
      @if (loading()) { <p class="loading" role="status">Loading product form…</p> }
      @if (error()) { <p class="alert" role="alert">{{ error() }}
        <button type="button" class="text-button" (click)="load()">Reload form</button></p> }
      @if (ready()) {
        <form class="panel stack editor" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="form-grid">
            <label class="field">Product name <input formControlName="name" required maxlength="150"></label>
            <label class="field"><span id="product-category-label">Category</span>
              <select formControlName="categoryId" aria-labelledby="product-category-label" required>
                <option [ngValue]="0" disabled>Select a category</option>
                @for (category of categories(); track category.id) { <option [ngValue]="category.id">{{ category.name }}</option> }
              </select>
            </label>
            <label class="field full">Description <textarea formControlName="description" required rows="4" maxlength="2000"></textarea></label>
            <label class="field full">Image URL
              <input formControlName="imageUrl" required maxlength="500" placeholder="/images/transit-pack.webp">
              <small>Use a local /images/ path or an HTTPS URL.</small>
            </label>
            <label class="field">Price (INR) <input formControlName="price" type="number" min="0.01" max="99999.99" step="0.01" required></label>
            <label class="field">Stock quantity <input formControlName="stock" type="number" min="0" max="1000000" step="1" required></label>
          </div>
          <label class="check"><input type="checkbox" formControlName="active"> Visible in the shop</label>
          @if (submitted() && form.invalid) { <p class="alert" role="alert">Complete all fields with a valid category, URL, price, and stock quantity.</p> }
          @if (!categories().length) { <p class="empty">Create a <a class="underlined" routerLink="/admin/categories">category</a> before adding a product.</p> }
          <div class="form-actions">
            <button class="button" type="submit" [disabled]="busy() || !categories().length">{{ busy() ? 'Saving…' : 'Save product' }}</button>
            <a class="button secondary" [routerLink]="destination">Cancel</a>
          </div>
        </form>
      }
    </section>
  `,
})
export class ProductEditor {
  readonly #route = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #api = inject(Api);
  readonly #toast = inject(Toast);

  readonly routeId = this.#route.snapshot.paramMap.get('id');
  readonly id = Number(this.routeId ?? 0);
  readonly destination = this.#route.snapshot.queryParamMap.get('from') === 'inventory' ? '/admin/inventory' : '/admin/products';
  readonly categories = signal<Category[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly ready = signal(false);
  readonly loading = signal(true);
  readonly submitted = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    categoryId: [0, [Validators.required, Validators.min(1)]],
    description: ['', [Validators.required, Validators.maxLength(2000)]],
    imageUrl: ['', [Validators.required, Validators.pattern(/^(https:\/\/\S+|\/images\/[a-zA-Z0-9._/-]+)$/)]],
    price: [0, [Validators.required, Validators.min(0.01), Validators.max(99999.99), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.max(1000000), Validators.pattern(/^\d+$/)]],
    version: [0],
    active: [true],
  });

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.ready.set(false);
    this.error.set('');
    this.submitted.set(false);
    if (this.routeId !== null && (!Number.isSafeInteger(this.id) || this.id < 1)) {
      this.error.set('Product ID is invalid.');
      this.loading.set(false);
      return;
    }
    forkJoin({ categories: this.#api.categories(), product: this.id ? this.#api.product(this.id, true) : of(null) }).subscribe({
      next: ({ categories, product }) => {
        this.categories.set(categories);
        if (product) this.form.patchValue({ ...product, categoryId: product.category.id });
        this.ready.set(true);
        this.loading.set(false);
      },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.#api.saveProduct(this.form.getRawValue(), this.id || undefined).subscribe({
      next: () => { this.#toast.show('Product saved.'); void this.#router.navigate([this.destination]); },
      error: error => { this.error.set(errorMessage(error)); this.busy.set(false); },
    });
  }
}
