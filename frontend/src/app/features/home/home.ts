import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Product } from '../../core/models';
import { ProductCard } from '../../shared/product-card';

@Component({
  imports: [ProductCard, RouterLink],
  template: `
    <div class="wrap">
      <section class="hero" aria-labelledby="hero-heading">
        <div class="hero-copy">
          <p class="eyebrow"><span></span> The everyday collection</p>
          <h1 id="hero-heading">Carry well.</h1>
          <p>Considered gear for where the day takes you. Shop versatile bags, travel essentials, and everyday objects.</p>
          <a class="button" routerLink="/shop">Explore the collection <span aria-hidden="true">↗</span></a>
        </div>
        <img src="/images/hero.webp" width="1536" height="1024"
            alt="Olive canvas backpack on a limestone plinth" fetchpriority="high">
      </section>

      <section class="featured" aria-labelledby="featured-title">
        <div class="section-heading">
          <h2 id="featured-title">The everyday edit</h2>
          <a class="underlined" routerLink="/shop">Shop all <span aria-hidden="true">↗</span></a>
        </div>
        @if (loading()) { <p class="loading" role="status">Loading products…</p> }
        @else if (error()) {
          <p class="alert" role="alert">{{ error() }} <button type="button" class="text-button" (click)="load()">Retry</button></p>
        } @else if (products().length === 0) {
          <p class="empty">The collection is currently empty.</p>
        } @else {
          <div class="product-grid">
            @for (product of products(); track product.id) { <app-product-card [product]="product" /> }
          </div>
        }
      </section>
    </div>
  `,
})
export class Home {
  readonly #api = inject(Api);
  readonly products = signal<Product[]>([]);
  readonly error = signal('');
  readonly loading = signal(true);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.#api.products({ size: 4, sort: "newest" }).subscribe({
      next: results => { this.products.set(results.items); this.loading.set(false); },
      error: error => { this.error.set(errorMessage(error)); this.loading.set(false); },
    });
  }
}
