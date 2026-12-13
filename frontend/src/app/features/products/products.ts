import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { Api, errorMessage } from '../../core/api';
import { Category, Listing, Product } from '../../core/models';
import { Pager } from '../../shared/pager';
import { ProductCard } from '../../shared/product-card';

@Component({
  imports: [ReactiveFormsModule, Pager, ProductCard],
  template: `
    <section class="wrap page">
      <header class="page-heading">
        <div>
          <h1 class="page-title">Shop the collection</h1>
          <p class="page-intro">Bags, travel essentials, and everyday objects.</p>
        </div>
      </header>
      <form class="filters" [formGroup]="form" (ngSubmit)="apply()">
        <label class="field">Search <input type="search" formControlName="q" placeholder="Search products" maxlength="150"></label>
        <label class="field">Category
          <select formControlName="category" (change)="apply()">
            <option value="0">All categories</option>
            @for (category of categories(); track category.id) { <option [value]="category.id">{{ category.name }}</option> }
          </select>
        </label>
        <label class="field">Sort by
          <select formControlName="sort" (change)="apply()">
            <option value="newest">Newest</option>
            <option value="name">Name</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
        </label>
        <button type="submit" class="button">Search</button>
      </form>
      @if (categoryError()) { <p class="alert" role="alert">{{ categoryError() }}</p> }
      @if (loading()) { <p class="loading" role="status">Loading products…</p> }
      @else if (error()) { <p class="alert" role="alert">{{ error() }} <button type="button" class="text-button" (click)="retry()">Retry</button></p> }
      @else if (listing(); as results) {
        <p class="results-count">{{ results.totalItems }} {{ results.totalItems === 1 ? 'product' : 'products' }}</p>
        @if (results.items.length) {
          <div class="product-grid">
            @for (product of results.items; track product.id) { <app-product-card [product]="product" /> }
          </div>
        } @else {
          <p class="empty">No products match your search. <button class="text-button underlined" type="button" (click)="reset()">Clear filters</button></p>
        }
        <app-pager [page]="results.page" [pages]="results.totalPages" (change)="apply($event)" />
      }
    </section>
  `,
})
export class ProductsPage {
  readonly #api = inject(Api);
  readonly #route = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #destroy = inject(DestroyRef);
  readonly #reload = new Subject<void>();
  readonly form = inject(FormBuilder).nonNullable.group({ q: '', category: '0', sort: 'newest' });
  readonly listing = signal<Listing<Product> | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly categoryError = signal('');
  readonly error = signal('');
  readonly loading = signal(true);

  constructor() {
    this.#api.categories().pipe(takeUntilDestroyed(this.#destroy)).subscribe({
      next: categories => this.categories.set(categories),
      error: error => this.categoryError.set(errorMessage(error)),
    });

    this.#route.queryParamMap.pipe(
      map(params => ({
        q: params.get('q') ?? '',
        category: params.get('category') ?? '0',
        sort: params.get('sort') ?? 'newest',
        page: Number(params.get('page') ?? 0),
      })),
      tap(({ q, category, sort }) => this.form.setValue({ q, category, sort })),
      switchMap(params => this.#reload.pipe(
        startWith(undefined),
        tap(() => { this.loading.set(true); this.error.set(''); }),
        switchMap(() => this.#api.products({ ...params, category: Number(params.category) }).pipe(
          catchError(error => { this.error.set(errorMessage(error)); return of(null); }),
        )),
      )),
      takeUntilDestroyed(this.#destroy),
    ).subscribe(listing => { this.listing.set(listing); this.loading.set(false); });
  }

  apply(page = 0): void {
    const { q, category, sort } = this.form.getRawValue();
    void this.#router.navigate([], {
      relativeTo: this.#route,
      queryParams: { q: q.trim() || null, category: category === '0' ? null : category, sort: sort === 'newest' ? null : sort, page: page || null },
    });
  }

  reset(): void {
    this.form.reset();
    this.apply();
  }

  retry(): void { this.#reload.next(); }
}
