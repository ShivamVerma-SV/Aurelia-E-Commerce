import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../core/models';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <article class="product-card">
      <a class="product-image" [routerLink]="['/products', product().id]" [attr.aria-label]="'View ' + product().name">
        <img [src]="product().imageUrl" [alt]="product().name" width="420" height="420" loading="lazy">
        @if (product().stock === 0) { <span class="product-stock">Out of stock</span> }
      </a>
      <div class="product-card-meta">
        <div>
          <span class="product-category">{{ product().category.name }}</span>
          <h3><a [routerLink]="['/products', product().id]">{{ product().name }}</a></h3>
        </div>
        <span>{{ product().price | currency: 'INR' : 'symbol' : '1.0-2' }}</span>
      </div>
    </article>
  `,
})
export class ProductCard {
  readonly product = input.required<Product>();
}
